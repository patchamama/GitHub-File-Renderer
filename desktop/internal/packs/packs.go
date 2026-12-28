// Package packs keeps an app on this computer so that it needs no network after the first time. A repository with many files
// may bring them in packs (app.json, "packs"): an index says in which pack each file is and which packs belong together.
package packs

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"errors"
	"io"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
)

// Group is what a person chooses to keep: a language, a chapter.
type Group struct {
	ID     string            `json:"id"`
	Title  map[string]string `json:"title"`
	For    []string          `json:"for"`  // languages it is kept for without asking, "*" for all; null: only when it is asked for
	Size   int64             `json:"size"` // to download
	Pieces []int             `json:"pieces"`
}

// Index is packs/index.json(.gz) of a repository.
type Index struct {
	Groups []Group `json:"groups"`
	Pieces []piece `json:"pieces"`
	Files  map[string]map[string][3]int64
}

type piece struct {
	Name       string
	Size, Open int64
}

func (p *piece) UnmarshalJSON(b []byte) error {
	return json.Unmarshal(b, &[]any{&p.Name, &p.Size, &p.Open})
}

var name = regexp.MustCompile(`^[A-Za-z0-9_-]{8,80}$`)

// Read understands an index, plain or compressed.
func Read(b []byte) (*Index, error) {
	b, err := open(b, 256<<20)
	if err != nil {
		return nil, err
	}
	x := &Index{}
	if err := json.Unmarshal(b, x); err != nil {
		return nil, err
	}
	for _, p := range x.Pieces {
		if !name.MatchString(p.Name) || p.Open < 0 || p.Open > 1<<30 {
			return nil, errors.New("the index of the packs is damaged")
		}
	}
	for _, g := range x.Groups {
		for _, n := range g.Pieces {
			if n < 0 || n >= len(x.Pieces) {
				return nil, errors.New("the index of the packs is damaged")
			}
		}
	}
	return x, nil
}

func open(b []byte, most int64) ([]byte, error) {
	if !bytes.HasPrefix(b, []byte{0x1f, 0x8b}) {
		return b, nil
	}
	z, err := gzip.NewReader(bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	return io.ReadAll(io.LimitReader(z, most))
}

// Store reads from the packs kept in Dir and gets the missing ones with Get (a path of the repository, next to the index).
type Store struct {
	*Index
	Dir string
	At  string // folder of the index in the repository
	Get func(ctx context.Context, path string) ([]byte, error)

	mu   sync.Mutex
	busy map[int]*sync.Mutex
}

// Has says whether a file travels in a pack.
func (s *Store) Has(file string) bool { _, ok := s.find(file); return ok }

func (s *Store) find(file string) ([3]int64, bool) {
	dir, base := path.Split(file)
	e, ok := s.Files[strings.TrimSuffix(dir, "/")][base]
	return e, ok && e[0] >= 0 && e[0] < int64(len(s.Pieces))
}

func (s *Store) file(n int) string { return filepath.Join(s.Dir, s.Pieces[n].Name) }

// Kept says whether a pack is on this computer.
func (s *Store) Kept(n int) bool {
	i, err := os.Stat(s.file(n))
	return err == nil && i.Size() == s.Pieces[n].Open
}

// Keep brings one pack, unless it is there.
func (s *Store) Keep(ctx context.Context, n int) error {
	s.mu.Lock()
	if s.busy == nil {
		s.busy = map[int]*sync.Mutex{}
	}
	one := s.busy[n]
	if one == nil {
		one = &sync.Mutex{}
		s.busy[n] = one
	}
	s.mu.Unlock()
	one.Lock() // two requests for the same pack bring it once
	defer one.Unlock()
	if s.Kept(n) {
		return nil
	}
	b, err := s.Get(ctx, path.Join(s.At, s.Pieces[n].Name+".gz"))
	if err != nil {
		return err
	}
	if b, err = open(b, s.Pieces[n].Open+1); err != nil {
		return err
	}
	if int64(len(b)) != s.Pieces[n].Open {
		return errors.New("a pack arrived damaged")
	}
	if err := os.MkdirAll(s.Dir, 0o700); err != nil {
		return err
	}
	part := s.file(n) + ".part"
	if err := os.WriteFile(part, b, 0o600); err != nil {
		return err
	}
	return os.Rename(part, s.file(n))
}

// Read gives a file; ok is false when it is in no pack.
func (s *Store) Read(ctx context.Context, file string) (b []byte, ok bool, err error) {
	e, ok := s.find(file)
	if !ok {
		return nil, false, nil
	}
	if e[1] < 0 || e[2] < 0 || e[1]+e[2] > s.Pieces[e[0]].Open {
		return nil, true, errors.New("the index of the packs is damaged")
	}
	if err := s.Keep(ctx, int(e[0])); err != nil {
		return nil, true, err
	}
	f, err := os.Open(s.file(int(e[0])))
	if err != nil {
		return nil, true, err
	}
	defer f.Close()
	b = make([]byte, e[2])
	_, err = f.ReadAt(b, e[1])
	return b, true, err
}

// Usual are the groups kept without asking for a person of this language.
func (x *Index) Usual(lang string) []string {
	out := []string{}
	some := slices.ContainsFunc(x.Groups, func(g Group) bool { return slices.Contains(g.For, lang) })
	if !some {
		lang = "en"
	}
	for _, g := range x.Groups {
		if slices.Contains(g.For, "*") || slices.Contains(g.For, lang) {
			out = append(out, g.ID)
		}
	}
	return out
}

// State is a group as the person sees it.
type State struct {
	Group
	Pieces int   `json:"pieces"`
	Have   int   `json:"have"`
	Want   bool  `json:"want"`
	Kept   int64 `json:"kept"`
}

// States tells how much of every group is here.
func (s *Store) States(want []string) []State {
	out := []State{}
	for _, g := range s.Groups {
		e := State{Group: g, Pieces: len(g.Pieces), Want: slices.Contains(want, g.ID)}
		for _, n := range g.Pieces {
			if s.Kept(n) {
				e.Have++
				e.Kept += s.Pieces[n].Size
			}
		}
		out = append(out, e)
	}
	return out
}

// Fetch brings the wanted groups, three packs at a time; without a network it goes on trying. It returns when all is here or
// ctx ends.
func (s *Store) Fetch(ctx context.Context, want []string) {
	todo := []int{}
	for _, g := range s.Groups {
		if slices.Contains(want, g.ID) {
			todo = append(todo, g.Pieces...)
		}
	}
	jobs, all := make(chan int), sync.WaitGroup{}
	for range 3 {
		all.Go(func() {
			for n := range jobs {
				for wait := 5 * time.Second; s.Keep(ctx, n) != nil; wait = min(2*wait, 5*time.Minute) {
					select {
					case <-ctx.Done():
						return
					case <-time.After(wait):
					}
				}
			}
		})
	}
	for _, n := range todo {
		select {
		case jobs <- n:
			continue
		case <-ctx.Done():
		}
		break
	}
	close(jobs)
	all.Wait()
}

// Drop removes what no wanted group needs.
func (s *Store) Drop(want []string) {
	need := map[string]bool{}
	for _, g := range s.Groups {
		if slices.Contains(want, g.ID) {
			for _, n := range g.Pieces {
				need[s.Pieces[n].Name] = true
			}
		}
	}
	list, _ := os.ReadDir(s.Dir)
	for _, e := range list {
		if name.MatchString(e.Name()) && !need[e.Name()] {
			os.Remove(filepath.Join(s.Dir, e.Name()))
		}
	}
}
