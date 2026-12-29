package server

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/packs"
)

// A repository without packs is kept whole when it is not larger than this.
const mostFiles, mostBytes = 4000, 600 << 20

func (s *Server) wishes() string { return filepath.Join(connect.Folder(s.App.ID), "offline.json") }

// wanted are the groups the person chose, or the usual ones for the language of this computer.
func (s *Server) wanted(o opened) []string {
	var w struct {
		Repo string
		Want []string
	}
	if b, err := os.ReadFile(s.wishes()); err == nil && json.Unmarshal(b, &w) == nil && w.Repo == o.to.Repo {
		return w.Want
	}
	if o.to.Local != "" {
		return nil // it is here already
	}
	if o.packs == nil {
		return []string{"all"}
	}
	return o.packs.Usual(s.Lang)
}

// keep brings to this computer what is needed to work without a network, while the app is already in use.
func (s *Server) keep(want []string) {
	ctx, stop := context.WithCancel(context.Background())
	s.mu.Lock()
	if s.now.stop != nil {
		s.now.stop()
	}
	s.now.want, s.now.stop, s.now.busy = want, stop, len(want) > 0
	o, c := s.now, s.Client
	s.mu.Unlock()
	go func() {
		if o.packs != nil {
			o.packs.Fetch(ctx, want)
		} else if len(want) > 0 {
			list, short, err := c.Tree(ctx, o.to.Repo, o.to.Ref)
			some, size := []string{}, int64(0)
			for _, e := range list {
				if !e.Dir && (o.dir == "" || strings.HasPrefix(e.Path, o.dir+"/")) {
					some = append(some, e.Path)
					size += e.Size
				}
			}
			if err == nil && !short && len(some) <= mostFiles && size <= mostBytes {
				for n, p := range some {
					if ctx.Err() != nil {
						return
					}
					c.File(ctx, o.to.Repo, o.to.Ref, p)
					s.mu.Lock()
					s.now.loose = looseState{len(some), n + 1}
					s.mu.Unlock()
				}
			}
		}
		if ctx.Err() == nil {
			s.mu.Lock()
			s.now.busy = false
			s.mu.Unlock()
		}
	}()
}

// offline answers for one app: what is kept, and what the person wants kept.
func (s *Server) offline(w http.ResponseWriter, r *http.Request) {
	if r.Method == "POST" {
		var in struct {
			Want []string
			Drop bool
		}
		if r.Header.Get("X-App") != "1" || json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<16)).Decode(&in) != nil {
			http.Error(w, "not from the app", http.StatusForbidden)
			return
		}
		s.mu.RLock()
		o := s.now
		s.mu.RUnlock()
		b, _ := json.Marshal(map[string]any{"Repo": o.to.Repo, "Want": in.Want})
		os.MkdirAll(filepath.Dir(s.wishes()), 0o700)
		os.WriteFile(s.wishes(), b, 0o600)
		s.keep(in.Want)
		if in.Drop && o.packs != nil {
			o.packs.Drop(in.Want)
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	groups := []packs.State{}
	if s.now.packs != nil {
		groups = s.now.packs.States(s.now.want)
	}
	reply(w, map[string]any{"groups": groups, "busy": s.now.busy, "files": s.now.loose.Files, "have": s.now.loose.Have}, nil)
}
