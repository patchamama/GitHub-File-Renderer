package server

import (
	"context"
	"encoding/json"
	"errors"
	"html"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"

	"github-file-renderer/internal/backend"
	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/github"
	"github-file-renderer/internal/packs"
)

// Manifest is app.json, which a repository may have to say how it wants to be shown. Without it index.html is opened, or README.md.
type Manifest struct {
	Title   string        `json:"title"`
	Entry   string        `json:"entry"`
	Icon    string        `json:"icon"`
	Files   bool          `json:"files"` // may the page keep files on this computer? (/__app/files/)
	Packs   string        `json:"packs"` // index of the packs, for a repository with very many files (internal/packs)
	Backend *backend.Spec `json:"backend"`
}

// opened is what goes with the repository that is open now.
type opened struct {
	to       connect.To
	dir      string
	manifest Manifest
	program  *backend.Server
	step     string // what the backend is doing, for the person who waits
	fail     string
	packs    *packs.Store
	want     []string           // groups of the packs kept for use without a network
	stop     context.CancelFunc // ends the download
	busy     bool
	frame    bool   // a website that lets itself be shown inside
	picture  []byte // of a website
	kind     string
	loose    looseState
}

// looseState is the download of a repository without packs.
type looseState struct{ Files, Have int }

func missing(err error) bool {
	var g *github.Error
	return errors.As(err, &g) && g.Code == 404
}

// published finds what the repository shows on GitHub Pages: its branch and folder, or the usual places when the key may not ask.
func published(ctx context.Context, c *github.Client, t *connect.To) error {
	r, err := c.Repo(ctx, t.Repo)
	if err != nil {
		return err
	}
	places := [][2]string{{"gh-pages", ""}, {r.Branch, "docs"}, {r.Branch, "dist"}, {r.Branch, "public"}, {r.Branch, ""}}
	if branch, dir, err := c.Pages(ctx, t.Repo); err == nil && branch != "" {
		places = append([][2]string{{branch, dir}}, places...)
	}
	for _, p := range places {
		if _, err = c.File(ctx, t.Repo, p[0], path.Join(p[1], "index.html")); err == nil {
			t.Ref, t.Path, t.Deploy = p[0], p[1], false
			return nil
		} else if !missing(err) {
			return err
		}
	}
	if r.Pages && !r.Private { // a workflow publishes it: it is in no branch, but everybody can see it
		owner, name, _ := strings.Cut(r.Name, "/")
		at := "https://" + strings.ToLower(owner) + ".github.io/"
		if !strings.EqualFold(name, owner+".github.io") {
			at += name + "/"
		}
		*t = connect.To{Site: at}
		return nil
	}
	return &github.Error{Code: 410, Text: "nothing published"}
}

var titled = regexp.MustCompile(`(?is)<title[^>]*>([^<]{1,80})</title>`)

func heading(b []byte) string {
	if m := titled.FindSubmatch(b[:min(len(b), 1<<16)]); m != nil {
		return strings.Join(strings.Fields(html.UnescapeString(string(m[1]))), " ")
	}
	return ""
}

var linked, pointed = regexp.MustCompile(`(?i)<link\b[^>]*\brel=["']?(?:shortcut )?icon["']?[^>]*>`), regexp.MustCompile(`(?i)\bhref=["']?([^"'\s>:]+\.(?:svg|png|ico|jpe?g|webp|gif))["'\s>]`)

// picture is the icon a page names, beside it.
func picture(b []byte) string {
	if m := pointed.FindSubmatch(linked.Find(b[:min(len(b), 1<<16)])); m != nil && m[1][0] != '/' {
		if p, err := url.PathUnescape(string(m[1])); err == nil {
			return p
		}
	}
	return ""
}

// Show opens a repository in place of what was there. With test only it says whether it could.
func (s *Server) Show(ctx context.Context, t connect.To) error {
	if err := t.Check(); err != nil {
		return err
	}
	if t.Site != "" {
		return s.showSite(ctx, t, s.Named)
	}
	token := t.Token
	if token == "" && t.Host {
		var err error
		if token, err = github.HostToken(ctx); err != nil {
			return err
		}
	}
	if token == "" && t.Account != "" && s.Hub != nil {
		var err error
		if token, err = s.Hub.token(ctx, t.Account); err != nil {
			return err
		}
	}
	c := &github.Client{Token: token, Local: t.Local, Clock: s.saw, Cache: filepath.Join(Folder(s.App.ID), "files")}
	if t.Deploy {
		if err := published(ctx, c, &t); err != nil {
			return err
		}
		if t.Site != "" {
			return s.showSite(ctx, t, s.Named)
		}
	}
	if t.Ref == "" {
		r, err := c.Repo(ctx, t.Repo)
		if err != nil {
			return err
		}
		t.Ref, t.Private = r.Branch, r.Private
	} else if token != "" && !t.Private {
		if r, err := c.Repo(ctx, t.Repo); err == nil {
			t.Private = r.Private
		}
	}
	o := opened{to: t, dir: strings.Trim(path.Clean("/"+t.Path), "/")}
	entry := ""
	if path.Ext(o.dir) != "" { // a file: that one
		entry, o.dir = path.Base(o.dir), strings.TrimPrefix(path.Dir(o.dir), ".")
	}
	b, err := c.File(ctx, t.Repo, t.Ref, path.Join(o.dir, "app.json"))
	switch {
	case err == nil:
		if json.Unmarshal(b, &o.manifest) != nil {
			return errors.New("app.json: not valid JSON")
		}
	case !missing(err):
		return err
	}
	m := &o.manifest
	if m.Backend != nil {
		if err := m.Backend.Check(); err != nil {
			return err
		}
	}
	if entry == "" {
		entry = m.Entry
	}
	names := []string{entry}
	if entry == "" {
		names = []string{"index.html", "README.md"}
	}
	for i, n := range names {
		entry = path.Join(o.dir, n)
		if _, err = c.File(ctx, t.Repo, t.Ref, entry); err == nil || !missing(err) || i == len(names)-1 {
			break
		}
	}
	if err != nil {
		return err
	}
	if m.Packs != "" {
		b, err := c.File(ctx, t.Repo, t.Ref, path.Join(o.dir, m.Packs))
		if err != nil {
			return err
		}
		x, err := packs.Read(b)
		if err != nil {
			return err
		}
		o.packs = &packs.Store{Index: x, Dir: filepath.Join(connect.Folder(s.App.ID), "packs"), At: path.Dir(path.Join(o.dir, m.Packs)), Get: func(ctx context.Context, p string) ([]byte, error) { return c.Fetch(ctx, t.Repo, t.Ref, p) }}
	}
	if chosen := path.Ext(strings.Trim(t.Path, "/")) != "" && path.Base(t.Path) != m.Entry; isPage(entry) && (chosen || t.Local != "" && m.Title == "") {
		if b, err := c.File(ctx, t.Repo, t.Ref, entry); err == nil { // a page chosen by itself has its own name and picture
			if h := heading(b); h != "" {
				m.Title = h
			}
			if i := picture(b); i != "" {
				if i = path.Join(path.Dir(entry), i); o.dir == "" || strings.HasPrefix(i, o.dir+"/") {
					m.Icon = strings.TrimPrefix(strings.TrimPrefix(i, o.dir), "/")
				}
			}
		}
	}
	if m.Title == "" {
		m.Title = t.Repo[strings.Index(t.Repo, "/")+1:]
		if t.Path != "" { // a part of a repository is called by its own name
			m.Title = strings.TrimSuffix(path.Base(t.Path), path.Ext(t.Path))
			if up := path.Dir(strings.Trim(t.Path, "/")); (m.Title == "README" || m.Title == "index") && up != "." {
				m.Title = path.Base(up)
			}
			if m.Title == "README" || m.Title == "index" || m.Title == "docs" {
				m.Title = t.Repo[strings.Index(t.Repo, "/")+1:] + " · " + strings.TrimPrefix(t.Path, "/")
			}
		}
		m.Title = strings.ReplaceAll(m.Title, "-", " ")
	}
	if s.Named != "" {
		m.Title = s.Named
	}
	s.mu.Lock()
	old, stop := s.now.program, s.now.stop
	s.App = config.App{ID: s.App.ID, Title: m.Title, Repo: t.Repo, Ref: t.Ref, Entry: entry, Lang: s.App.Lang, Expires: s.App.Expires}
	s.Client, s.Files, s.now = c, nil, o
	s.mu.Unlock()
	if stop != nil {
		stop()
	}
	if old != nil {
		old.Stop()
	}
	s.keep(s.wanted(o))
	if m.Backend != nil && t.Backend {
		go s.startBackend(c, o)
	}
	return nil
}

func (s *Server) startBackend(c *github.Client, o opened) {
	step := func(text, fail string, p *backend.Server) bool {
		s.mu.Lock()
		defer s.mu.Unlock()
		if s.now.to != o.to {
			return false
		}
		s.now.step, s.now.fail, s.now.program = text, fail, p
		return true
	}
	step("files", "", nil)
	folder := path.Join(o.dir, o.manifest.Backend.Folder) + "/"
	list, short, err := c.Tree(context.Background(), o.to.Repo, o.to.Ref)
	if err == nil && short {
		err = errors.New("the repository is too large to find its backend")
	}
	files := map[string][]byte{}
	for _, e := range list {
		if name, ok := strings.CutPrefix(e.Path, folder); ok && !e.Dir && err == nil {
			files[name], err = c.File(context.Background(), o.to.Repo, o.to.Ref, e.Path)
		}
	}
	if err != nil {
		step("", err.Error(), nil)
		return
	}
	p, err := backend.Start(filepath.Join(connect.Folder(s.App.ID), "backend", strings.ReplaceAll(o.to.Repo, "/", "_")), *o.manifest.Backend, files, func(t string) { step(t, "", nil) })
	if err != nil {
		step("", err.Error(), nil)
	} else if !step("", "", p) {
		p.Stop()
	}
}

// Close ends what the app started.
func (s *Server) Close() {
	s.mu.Lock()
	p, stop := s.now.program, s.now.stop
	s.now.program, s.now.stop = nil, nil
	s.mu.Unlock()
	if stop != nil {
		stop()
	}
	if p != nil {
		p.Stop()
	}
}

// store answers /__app/files/: a folder of this computer where a page may keep its files, when app.json has "files": true.
func (s *Server) store(w http.ResponseWriter, r *http.Request) {
	if !s.now.manifest.Files {
		http.Error(w, "app.json does not ask for files", http.StatusForbidden)
		return
	}
	root := filepath.Join(connect.Folder(s.App.ID), "data", strings.ReplaceAll(s.App.Repo, "/", "_"))
	name := filepath.FromSlash(strings.TrimPrefix(r.URL.Path, "/__app/files/"))
	if name == "" && r.Method == "GET" {
		list := []string{}
		filepath.WalkDir(root, func(p string, d os.DirEntry, err error) error {
			if err == nil && !d.IsDir() {
				if n, err := filepath.Rel(root, p); err == nil {
					list = append(list, filepath.ToSlash(n))
				}
			}
			return nil
		})
		reply(w, map[string]any{"files": list}, nil)
		return
	}
	if !filepath.IsLocal(name) {
		http.NotFound(w, r)
		return
	}
	if os.MkdirAll(root, 0o700) != nil {
		http.Error(w, "no folder", http.StatusInternalServerError)
		return
	}
	dir, err := os.OpenRoot(root) // no link leads out of it
	if err != nil {
		http.Error(w, "no folder", http.StatusInternalServerError)
		return
	}
	defer dir.Close()
	switch r.Method {
	case "GET":
		f, err := dir.Open(name)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer f.Close()
		w.Header().Set("Content-Security-Policy", "sandbox")
		w.Header().Set("Content-Type", Kind(name, nil))
		if i, err := f.Stat(); err == nil {
			http.ServeContent(w, r, "", i.ModTime(), f)
		}
	case "PUT":
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 256<<20))
		if err == nil {
			if d := filepath.Dir(name); d != "." {
				err = dir.MkdirAll(d, 0o700)
			}
		}
		if err == nil {
			err = dir.WriteFile(name, b, 0o600)
		}
		reply(w, map[string]bool{"ok": true}, err)
	case "DELETE":
		reply(w, map[string]bool{"ok": true}, dir.Remove(name))
	default:
		http.Error(w, "GET, PUT or DELETE", http.StatusMethodNotAllowed)
	}
}
