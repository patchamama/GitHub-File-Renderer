// Command generator is the wizard that turns a file of a GitHub repository into apps. Without a browser it does the same from
// the command line: generator -config job.json
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"github-file-renderer/internal/build"
	"github-file-renderer/internal/config"
	"github-file-renderer/internal/github"
	"github-file-renderer/internal/server"
	"github-file-renderer/internal/window"
	"github-file-renderer/web"
)

// order is what the wizard, or the file of -config, asks for.
type order struct {
	App       config.App `json:"app"`
	Scope     string     `json:"scope"` // folder put inside; empty is the whole repository
	Icon      []byte     `json:"icon"`  // PNG in base64
	Platforms []string   `json:"platforms"`
	Folder    string     `json:"folder"`
}

type state struct {
	mu      sync.Mutex
	Running bool           `json:"running"`
	Step    string         `json:"step"` // download, or the platform being made
	Files   int            `json:"files"`
	Bytes   int64          `json:"bytes"`
	Results []build.Result `json:"results"`
	Error   string         `json:"error"`
}

func (s *state) set(f func(*state)) { s.mu.Lock(); f(s); s.mu.Unlock() }

func main() {
	job := flag.String("config", "", "generate what this JSON file describes, without the wizard")
	quiet := flag.Bool("no-window", false, "only write the address of the wizard")
	flag.Parse()
	client := &github.Client{Token: os.Getenv("GITHUB_TOKEN")}
	if *job != "" {
		if err := fromFile(client, *job); err != nil {
			fmt.Fprintln(os.Stderr, "ERROR:", err)
			os.Exit(1)
		}
		return
	}
	st := &state{}
	app := config.App{ID: "github-browser-app-generator", Title: "GitHub Browser App Generator", Browse: true}
	s := &server.Server{App: app, Web: web.Files, Client: client, Extra: routes(client, st), First: "wizard.html", Now: time.Now}
	at, err := s.Start()
	if err != nil && !errors.Is(err, server.ErrRunning) {
		fmt.Fprintln(os.Stderr, "ERROR:", err)
		os.Exit(1)
	}
	fmt.Println("Open", at)
	if !*quiet {
		own, failed := window.Open(at, filepath.Join(server.Folder(app.ID), "window"), "")
		if failed != nil {
			fmt.Fprintln(os.Stderr, failed)
		}
		if own {
			return
		}
	}
	if err == nil {
		fmt.Println("Ctrl+C closes the generator.")
		select {}
	}
}

func home() string {
	h, err := os.UserHomeDir()
	if err != nil {
		h = "."
	}
	return filepath.Join(h, "GitHub Browser Apps")
}

func routes(client *github.Client, st *state) http.Handler {
	m := http.NewServeMux()
	read := func(w http.ResponseWriter, r *http.Request, into any) bool {
		err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<20)).Decode(into)
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
		}
		return err == nil
	}
	m.HandleFunc("GET /__app/api/start", func(w http.ResponseWriter, r *http.Request) {
		var have []string
		for _, p := range build.Platforms {
			if _, err := build.Runner(p); err == nil || !strings.Contains(p, "-") {
				have = append(have, p)
			}
		}
		server.Reply(w, map[string]any{"folder": home(), "platforms": have, "here": strings.Replace(runtime.GOOS, "darwin", "macos", 1) + "-" + runtime.GOARCH, "expires": time.Now().AddDate(1, 0, 0).Format(time.DateOnly)}, nil)
	})
	// The session of the GitHub CLI of this computer, or a token: both stay in this process.
	m.HandleFunc("POST /__app/api/account", func(w http.ResponseWriter, r *http.Request) {
		var q struct {
			Token string
			CLI   bool
		}
		if !read(w, r, &q) {
			return
		}
		if q.CLI {
			t, err := github.CLIToken(r.Context())
			if err != nil {
				server.Reply(w, nil, err)
				return
			}
			q.Token = t
		}
		client.SetToken(q.Token)
		if q.Token == "" {
			server.Reply(w, map[string]string{"user": ""}, nil)
			return
		}
		user, err := client.User(r.Context())
		if err != nil {
			client.SetToken("")
		}
		server.Reply(w, map[string]string{"user": user}, err)
	})
	m.HandleFunc("GET /__app/api/repos", func(w http.ResponseWriter, r *http.Request) {
		list, err := client.Repos(r.Context())
		server.Reply(w, list, err)
	})
	m.HandleFunc("GET /__app/api/repo", func(w http.ResponseWriter, r *http.Request) {
		d, err := client.Repo(r.Context(), r.URL.Query().Get("repo"))
		server.Reply(w, d, err)
	})
	m.HandleFunc("GET /__app/api/progress", func(w http.ResponseWriter, r *http.Request) {
		st.mu.Lock()
		defer st.mu.Unlock()
		server.Reply(w, st, nil)
	})
	m.HandleFunc("POST /__app/api/generate", func(w http.ResponseWriter, r *http.Request) {
		var o order
		if !read(w, r, &o) {
			return
		}
		if err := o.check(); err != nil {
			server.Reply(w, nil, err)
			return
		}
		st.mu.Lock()
		busy := st.Running
		if !busy {
			st.Running, st.Step, st.Files, st.Bytes, st.Results, st.Error = true, "download", 0, 0, nil, ""
		}
		st.mu.Unlock()
		if busy {
			server.Reply(w, nil, errors.New("another app is being generated"))
			return
		}
		go func() {
			out, err := run(context.Background(), client, o, st)
			st.set(func(s *state) {
				s.Running, s.Results = false, out
				if err != nil {
					s.Error = err.Error()
				}
			})
		}()
		server.Reply(w, true, nil)
	})
	m.HandleFunc("POST /__app/api/show", func(w http.ResponseWriter, r *http.Request) {
		st.mu.Lock()
		var at string
		if len(st.Results) > 0 { // only a folder of ours: the page does not choose what is opened
			at = filepath.Dir(st.Results[0].Path)
		}
		st.mu.Unlock()
		if at == "" {
			server.Reply(w, nil, errors.New("nothing generated yet"))
			return
		}
		name := map[string]string{"windows": "explorer", "darwin": "open"}[runtime.GOOS]
		if name == "" {
			name = "xdg-open"
		}
		server.Reply(w, true, exec.Command(name, at).Start())
	})
	return m
}

func (o *order) check() error {
	if err := o.App.Check(); err != nil {
		return err
	}
	if o.App.Repo == "" {
		return errors.New("repo: missing")
	}
	if len(o.Platforms) == 0 {
		return errors.New("choose at least one platform")
	}
	if o.Folder == "" {
		o.Folder = home()
	}
	if !filepath.IsAbs(o.Folder) {
		return errors.New("folder: write the complete path")
	}
	o.Scope = strings.Trim(o.Scope, "/")
	if o.Scope != "" && o.App.Bundled && o.App.Entry != "" && !strings.HasPrefix(o.App.Entry, o.Scope+"/") {
		return errors.New("the file to open is outside of the folder put inside")
	}
	// Whoever takes the program apart finds the token: it must not open anything else.
	if t := o.App.Token; t != "" && !o.App.Bundled && !strings.HasPrefix(t, "github_pat_") {
		return errors.New("token: only a fine-grained one (github_pat_...), read-only and for this repository, may travel in an app")
	}
	return nil
}

func run(ctx context.Context, client *github.Client, o order, st *state) ([]build.Result, error) {
	if o.App.Ref == "" {
		d, err := client.Repo(ctx, o.App.Repo)
		if err != nil {
			return nil, err
		}
		o.App.Ref = d.Branch
	}
	var files map[string][]byte
	var err error
	if o.App.Bundled {
		files, err = client.Archive(ctx, o.App.Repo, o.App.Ref, func(p string) bool { return o.Scope == "" || strings.HasPrefix(p, o.Scope+"/") }, func(n int, b int64) { st.set(func(s *state) { s.Files, s.Bytes = n, b }) })
	} else if o.App.Entry != "" { // with the permission the app will have, not with ours
		_, err = (&github.Client{Token: o.App.Token}).File(ctx, o.App.Repo, o.App.Ref, o.App.Entry)
		var g *github.Error
		if errors.As(err, &g) && g.Code == 404 {
			err = errors.New("the app could not read the file: a private repository needs its own read-only token, or the content inside the app")
		}
	}
	if err != nil {
		return nil, err
	}
	return build.Run(build.Job{App: o.App, Files: files, Icon: o.Icon, Platforms: o.Platforms, Folder: o.Folder}, func(p string) { st.set(func(s *state) { s.Step = p }) })
}

func fromFile(client *github.Client, name string) error {
	b, err := os.ReadFile(name)
	if err != nil {
		return err
	}
	var o order
	if err := json.Unmarshal(b, &o); err != nil {
		return err
	}
	if o.App.Expires == "" {
		o.App.Expires = time.Now().AddDate(1, 0, 0).Format(time.DateOnly)
	} else if o.App.Expires == "never" {
		o.App.Expires = ""
	}
	if err := o.check(); err != nil {
		return err
	}
	out, err := run(context.Background(), client, o, &state{})
	failed := 0
	for _, r := range out {
		if r.Error != "" {
			failed++
			fmt.Printf("%-14s FAILED %s\n", r.Platform, r.Error)
			continue
		}
		fmt.Printf("%-14s %6.1f MB  %s\n", r.Platform, float64(r.Size)/1e6, r.Path)
	}
	if err == nil && failed > 0 {
		err = fmt.Errorf("%d platforms failed", failed)
	}
	return err
}
