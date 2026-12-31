package server

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/github"
	"github-file-renderer/internal/self"
	"github-file-renderer/internal/window"
)

// Account is one the person looks for repositories with. Its key stays in the folder of the program, except that of the
// computer, which is asked for again each time.
type Account struct {
	Login  string `json:"login"`
	System bool   `json:"system"`
	Token  string `json:"token,omitempty"`
}

func (h *Hub) accounts() []Account {
	list := []Account{}
	if b, err := os.ReadFile(filepath.Join(h.folder(), "accounts.json")); err == nil {
		json.Unmarshal(b, &list)
	}
	return list
}

func (h *Hub) save(name string, v any) error {
	b, err := json.Marshal(v)
	if err == nil {
		err = os.MkdirAll(h.folder(), 0o700)
	}
	if err == nil {
		err = os.WriteFile(filepath.Join(h.folder(), name), b, 0o600)
	}
	return err
}

// Token gives the key of an account; "" is no account.
func (h *Hub) token(ctx context.Context, login string) (string, error) {
	if login == "" {
		return "", nil
	}
	for _, a := range h.accounts() {
		if a.Login == login {
			if !a.System {
				return a.Token, nil
			}
			for _, t := range github.HostTokens(ctx, false) {
				if who, err := (&github.Client{Token: t}).User(ctx); err == nil && who == login {
					return t, nil
				}
			}
		}
	}
	return "", &github.Error{Code: 401, Text: "that account is not here any more"}
}

func (h *Hub) client(ctx context.Context, login string) (*github.Client, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if c := h.clients[login]; c != nil {
		return c, nil
	}
	t, err := h.token(ctx, login)
	if err != nil {
		return nil, err
	}
	if h.clients == nil {
		h.clients = map[string]*github.Client{}
	}
	h.clients[login] = &github.Client{Token: t}
	return h.clients[login], nil
}

func (h *Hub) drop(login string) { h.mu.Lock(); delete(h.clients, login); h.mu.Unlock() }

// add an account by its key, or those the computer has: Git and the GitHub CLI are asked, which may open their own window.
func (h *Hub) sign(ctx context.Context, token string, system bool) ([]Account, error) {
	list, some := h.accounts(), []string{token}
	if system {
		if some = github.HostTokens(ctx, true); len(some) == 0 {
			return nil, &github.Error{Code: 424, Text: "no account of GitHub on this computer"}
		}
	}
	var last error
	found := false
	for _, t := range some {
		who, err := (&github.Client{Token: t}).User(ctx)
		if err != nil {
			last = err
			continue
		}
		found = true
		a := Account{Login: who, System: system}
		if !system {
			a.Token = t
		}
		list = append(slices.DeleteFunc(list, func(x Account) bool { return x.Login == who }), a)
		h.drop(who)
	}
	if !found {
		return nil, last
	}
	return list, h.save("accounts.json", list)
}

func names(list []Account) []Account { // for the page: never the keys
	out := []Account{}
	for _, a := range list {
		out = append(out, Account{Login: a.Login, System: a.System})
	}
	return out
}

// readable are the files that can be opened by themselves.
func readable(p string) bool {
	e := strings.ToLower(path.Ext(p))
	return e == ".html" || e == ".htm" || e == ".pdf" || e == ".png" || e == ".jpg" || e == ".jpeg" || e == ".gif" || e == ".webp" || e == ".svg" || isText(p) || isCode(p)
}

// Prefs are the settings of the person.
type Prefs struct {
	Skin    string `json:"skin"`
	View    string `json:"view"` // small, list, details or "" for large icons
	Mode    string `json:"mode"` // light, dark or "" as the system
	Lang    string `json:"lang"`
	Browser string `json:"browser"`
	Accent  string `json:"accent"`
	Radius  int    `json:"radius"`
	Font    string `json:"font"`
	Hide    bool   `json:"hide"`     // the examples
	NoCheck bool   `json:"nocheck"`  // does not look for updates by itself
	Pad     string `json:"pad"`      // simulated mouse: ask, on or off
	Keys    string `json:"keys"`     // the same for the keyboard
	Style   string `json:"padStyle"` // track or finger
	Speed   int    `json:"padSpeed"`
	Source  bool   `json:"source"` // a tab with the text of a Markdown page
	Auto    bool   `json:"auto"`   // installs them without asking
}

// Settings reads them.
func (h *Hub) Settings() Prefs {
	var p Prefs
	if b, err := os.ReadFile(filepath.Join(h.folder(), "prefs.json")); err == nil {
		json.Unmarshal(b, &p)
	}
	return p
}

// admin answers what only the page of the cards asks: accounts, their repositories, settings, copies and versions.
func (h *Hub) admin(w http.ResponseWriter, r *http.Request, what, id string) bool {
	if !slices.Contains([]string{"accounts", "repos", "tree", "prefs", "browse", "copy", "update", "pick"}, what) {
		return false // its body is for somebody else
	}
	q, ctx := r.URL.Query(), r.Context()
	var in struct {
		Token, Forget, URL string
		System, Folder     bool
		Prefs              *Prefs
	}
	post := r.Method == "POST"
	if post && json.NewDecoder(io.LimitReader(r.Body, 1<<16)).Decode(&in) != nil {
		http.Error(w, "not from the app", http.StatusForbidden)
		return true
	}
	switch what {
	case "accounts":
		list, err := h.accounts(), error(nil)
		if post && in.Forget != "" {
			list = slices.DeleteFunc(list, func(a Account) bool { return a.Login == in.Forget })
			h.drop(in.Forget)
			err = h.save("accounts.json", list)
		} else if post {
			list, err = h.sign(ctx, strings.TrimSpace(in.Token), in.System)
		}
		out := map[string]any{"accounts": names(list)}
		if !post && len(list) == 0 { // only their names, to offer them
			out["found"] = github.HostUsers(ctx)
		}
		reply(w, out, err)
	case "repos":
		c, err := h.client(ctx, q.Get("account"))
		var list []github.Repo
		if err == nil {
			if word := strings.TrimSpace(q.Get("q")); q.Get("all") != "" {
				list, err = c.Search(ctx, word)
			} else {
				list, err = c.Repos(ctx)
			}
		}
		reply(w, map[string]any{"repos": list}, err)
	case "tree":
		c, err := h.client(ctx, q.Get("account"))
		if err != nil {
			reply(w, nil, err)
			return true
		}
		repo, err := c.Repo(ctx, q.Get("repo"))
		if err != nil {
			reply(w, nil, err)
			return true
		}
		all, short, err := c.Tree(ctx, repo.Name, repo.Branch)
		var g *github.Error
		if errors.As(err, &g) && g.Code == 409 { // an empty repository
			err = nil
		}
		files := []string{}
		for _, e := range all {
			if !e.Dir && readable(e.Path) && len(files) < 5000 {
				files = append(files, e.Path)
			}
		}
		reply(w, map[string]any{"repo": repo, "files": files, "short": short}, err)
	case "prefs":
		if post && in.Prefs != nil {
			if err := h.save("prefs.json", in.Prefs); err != nil {
				reply(w, nil, err)
				return true
			}
		}
		reply(w, map[string]any{"prefs": h.Settings(), "browsers": window.List(), "version": self.Version, "date": self.Date}, nil)
	case "browse": // in the usual browser, where the person has the session of GitHub
		if !post || !strings.HasPrefix(in.URL, "https://github.com/") {
			http.Error(w, "only pages of GitHub", http.StatusForbidden)
			return true
		}
		reply(w, map[string]bool{"ok": true}, window.Show(in.URL))
	case "pick": // the window of the system to choose a file; the page never learns more than what was chosen
		if !post {
			http.Error(w, "POST", http.StatusMethodNotAllowed)
			return true
		}
		at, err := window.Pick(ctx, in.Folder)
		reply(w, map[string]string{"path": at}, err)
	case "copy":
		if !post {
			http.Error(w, "POST", http.StatusMethodNotAllowed)
			return true
		}
		k, err := h.Get(ctx, id)
		if err != nil {
			reply(w, nil, err)
			return true
		}
		t := k.now.to
		if t.Local == "" && (t.Token == "" && t.Private || strings.HasPrefix(t.Token, "gh") && !strings.HasPrefix(t.Token, "github_pat_")) {
			reply(w, nil, &github.Error{Code: 409, Text: "a program for somebody else needs an app opened with its own key"})
			return true
		}
		at, err := self.Copy(config.App{ID: "one-" + id, Title: k.App.Title, Open: connect.Code(t)}, self.Desk())
		reply(w, map[string]string{"path": at}, err)
	case "update":
		ctx, stop := context.WithTimeout(ctx, 10*time.Minute)
		defer stop()
		n, err := self.Check(ctx)
		if err == nil && n != nil && post {
			if err = self.Update(ctx, n); err == nil {
				reply(w, map[string]bool{"again": true}, nil)
				go func() { time.Sleep(700 * time.Millisecond); h.Close(); self.Restart(h.Window.key) }()
				return true
			}
		}
		reply(w, map[string]any{"version": self.Version, "news": n}, err)
	}
	return true
}
