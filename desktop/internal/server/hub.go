package server

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/github"
)

// Hub is the collection of apps of a person: a window with a card for each (connect.html). Every app is a server of its own, with
// its own address, so that what one page keeps in the browser is not seen by another, and with its own key, files and backend.
type Hub struct {
	Window *Server    // the one that shows the cards
	Preset connect.To // the only repository that can be opened: just the key is asked for

	Single string // code of the only app of a copy of the program

	mu      sync.Mutex
	kids    map[string]*kid
	clients map[string]*github.Client // of the accounts
}

type kid struct {
	*Server
	at string // address to open it; empty: not started
}

// Card is an app in the list that is remembered.
type Card struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	From  string `json:"from,omitempty"`  // to the page: what it opens
	Lends bool   `json:"lends,omitempty"` // to the page: it may read a folder of the account
	Icon  string `json:"icon,omitempty"`  // type of the picture kept beside the list; to the page: its address
}

// collection says whether this window shows the cards.
func (s *Server) collection() bool { return s.Hub != nil && s.Hub.Window == s }

func (h *Hub) folder() string { return connect.Folder(h.Window.App.ID) }

func (h *Hub) name(id string) string { return h.Window.App.ID + "-" + id } // of the folders of an app

// Cards reads the list.
func (h *Hub) Cards() []Card {
	list := []Card{}
	if b, err := os.ReadFile(filepath.Join(h.folder(), "apps.json")); err == nil {
		json.Unmarshal(b, &list)
	}
	return list
}

func (h *Hub) write(list []Card) error {
	b, err := json.Marshal(list)
	if err == nil {
		err = os.MkdirAll(h.folder(), 0o700)
	}
	if err == nil {
		err = os.WriteFile(filepath.Join(h.folder(), "apps.json"), b, 0o600)
	}
	return err
}

func valid(id string) bool { return len(id) == 10 && strings.Trim(id, "0123456789abcdef") == "" }

func (h *Hub) fresh(id string) *kid {
	w := h.Window
	return &kid{Server: &Server{App: config.App{ID: h.name(id), Title: "App", Lang: w.App.Lang, Expires: w.App.Expires}, Web: w.Web, Now: w.Now, Lang: w.Lang, Hub: h}}
}

// Get gives an app of the list, opening its repository the first time.
func (h *Hub) Get(ctx context.Context, id string) (*kid, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if k := h.kids[id]; k != nil {
		return k, nil
	}
	if !valid(id) {
		return nil, &github.Error{Code: 404, Text: "no such app"}
	}
	t, err := connect.Load(h.name(id))
	if err != nil {
		return nil, &github.Error{Code: 404, Text: "no such app"}
	}
	k := h.fresh(id)
	for _, c := range h.Cards() {
		if c.ID == id && t.Site != "" {
			k.Named = c.Title
		}
	}
	if err := k.Show(ctx, t); err != nil {
		return nil, err
	}
	h.put(id, k)
	return k, nil
}

func (h *Hub) put(id string, k *kid) {
	if h.kids == nil {
		h.kids = map[string]*kid{}
	}
	h.kids[id] = k
}

// Address starts an app and gives the address of its window.
func (h *Hub) Address(k *kid) (string, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if k.at == "" {
		at, err := k.Start()
		if err != nil && !errors.Is(err, ErrRunning) {
			return "", err
		}
		k.at = at
	}
	return k.at, nil
}

// settings is the address of the page with the settings of an app, in the window of the cards.
func (h *Hub) settings(s *Server, all bool) string {
	id := strings.TrimPrefix(s.App.ID, h.Window.App.ID+"-")
	to := "?app=" + id + "&settings"
	if all {
		to = "?all"
	}
	return "http://" + h.Window.host + "/__app/open?k=" + url.QueryEscape(h.Window.key) + "&to=" + url.QueryEscape("/__app/web/connect.html"+to)
}

// add opens a repository and puts it in the list.
func (h *Hub) add(ctx context.Context, t connect.To, title string) (string, error) {
	k := h.fresh("0000000000")
	k.Named = title
	if err := k.Show(ctx, t); err != nil { // first with a name for the time being: the branch may not be known yet
		return "", err
	}
	t = k.now.to
	id := t.ID()
	k.Close()
	os.RemoveAll(connect.Folder(h.name("0000000000")))
	next := h.fresh(id)
	next.Named = k.App.Title
	if err := next.Show(ctx, t); err != nil {
		return "", err
	}
	if err := connect.Save(h.name(id), t); err != nil {
		return "", err
	}
	card := Card{ID: id, Title: next.App.Title}
	if i := next.now.manifest.Icon; i != "" {
		if b, err := next.read(ctx, t.Repo, t.Ref, strings.TrimPrefix(next.now.dir+"/"+i, "/")); err == nil && len(b) < 4<<20 {
			if os.WriteFile(filepath.Join(connect.Folder(h.name(id)), "icon"), b, 0o600) == nil {
				card.Icon = Kind(i, b)
			}
		}
	}
	if p := next.now.picture; p != nil && os.WriteFile(filepath.Join(connect.Folder(h.name(id)), "icon"), p, 0o600) == nil {
		card.Icon = next.now.kind
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if old := h.kids[id]; old != nil { // open already: it goes on at the same address, with the new key
		next.Close()
		if err := old.Show(ctx, t); err != nil {
			return "", err
		}
	} else {
		h.put(id, next)
	}
	list := h.Cards()
	for i := range list {
		if list[i].ID == id {
			list[i] = card
			return id, h.write(list)
		}
	}
	return id, h.write(append(list, card))
}

// Close ends what the apps started.
func (h *Hub) Close() {
	h.mu.Lock()
	defer h.mu.Unlock()
	for _, k := range h.kids {
		k.Close()
	}
}

// First is the address to begin with: the cards, or the app itself when the program is made for a single one.
func (h *Hub) First(at string) string {
	if list := h.Cards(); (h.Preset.Repo != "" || h.Single != "") && len(list) == 1 {
		ctx, stop := context.WithTimeout(context.Background(), 40*time.Second)
		defer stop()
		if k, err := h.Get(ctx, list[0].ID); err == nil && !k.waits() {
			if a, err := h.Address(k); err == nil {
				return a
			}
		}
	}
	return at
}

// Open adds an app and gives the address of its window.
func (h *Hub) Open(t connect.To) (string, error) {
	ctx, stop := context.WithTimeout(context.Background(), 40*time.Second)
	defer stop()
	id, err := h.add(ctx, t, "")
	if err != nil {
		return "", err
	}
	k, err := h.Get(ctx, id)
	if err != nil {
		return "", err
	}
	return h.Address(k)
}

// waits: its backend needs permission or is starting.
func (k *kid) waits() bool {
	k.Server.mu.RLock()
	defer k.Server.mu.RUnlock()
	return k.now.manifest.Backend != nil && k.now.program == nil
}

// ServeHTTP answers /__app/connect/ to the page connect.html.
func (h *Hub) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	what, id := strings.TrimPrefix(r.URL.Path, "/__app/connect/"), r.URL.Query().Get("app")
	if r.Method != "GET" && (r.Method != "POST" || r.Header.Get("X-App") != "1") {
		http.Error(w, "not from the app", http.StatusForbidden)
		return
	}
	switch what {
	case "apps":
		list := h.Cards()
		for i := range list {
			if t, err := connect.Load(h.name(list[i].ID)); err == nil {
				list[i].Lends = t.Lends != ""
				if list[i].From = t.Site; t.Site == "" {
					list[i].From = t.Repo + "|" + t.Ref + "|" + t.Path
				}
			}
			if list[i].Icon != "" {
				list[i].Icon = "/__app/connect/icon?app=" + list[i].ID
			}
		}
		reply(w, map[string]any{"apps": list, "preset": h.Preset.Repo != "", "single": h.Single != "", "title": h.Window.App.Title}, nil)
		return
	case "icon":
		for _, c := range h.Cards() {
			if c.ID == id && c.Icon != "" {
				if b, err := os.ReadFile(filepath.Join(connect.Folder(h.name(id)), "icon")); err == nil {
					w.Header().Set("Content-Type", c.Icon)
					w.Header().Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox")
					w.Write(b)
					return
				}
			}
		}
		http.NotFound(w, r)
		return
	case "open":
		h.open(w, r, id)
		return
	}
	if h.admin(w, r, what, id) {
		return
	}
	k, err := h.Get(r.Context(), id)
	if err != nil && !(what == "forget" && valid(id)) {
		reply(w, nil, err)
		return
	}
	switch what {
	case "state":
		at, err := h.Address(k)
		k.Server.mu.RLock()
		defer k.Server.mu.RUnlock()
		o := k.now
		reply(w, map[string]any{"title": k.App.Title, "home": at, "asksBackend": o.manifest.Backend != nil && !o.to.Backend, "private": o.to.Private, "local": o.to.Local != "", "site": o.to.Site != "", "own": o.to.Token != "", "repo": o.to.Repo, "ref": o.to.Ref, "path": o.to.Path, "step": o.step, "fail": o.fail, "ready": o.manifest.Backend == nil || o.program != nil}, err)
	case "offline":
		k.offline(w, r)
	case "code":
		if k.now.to.Local != "" {
			reply(w, nil, &github.Error{Code: 422, Text: "a folder of this computer"})
			return
		}
		if t := k.now.to.Token; t == "" && k.now.to.Private || strings.HasPrefix(t, "gh") && !strings.HasPrefix(t, "github_pat_") { // the session of this computer is never handed over
			reply(w, nil, &github.Error{Code: 409, Text: "a code needs an app opened with its own key"})
			return
		}
		reply(w, map[string]string{"code": connect.Code(k.now.to)}, nil)
	case "forget":
		if r.Method != "POST" {
			http.Error(w, "POST", http.StatusMethodNotAllowed)
			return
		}
		h.mu.Lock()
		defer h.mu.Unlock()
		if k != nil {
			k.Close()
		}
		delete(h.kids, id)
		list := []Card{}
		for _, c := range h.Cards() {
			if c.ID != id {
				list = append(list, c)
			}
		}
		os.RemoveAll(connect.Folder(h.name(id)))
		os.RemoveAll(Folder(h.name(id)))
		reply(w, map[string]bool{"ok": true}, h.write(list))
	default:
		http.NotFound(w, r)
	}
}

func (h *Hub) open(w http.ResponseWriter, r *http.Request, id string) {
	var in struct {
		Code, Address, Token, Account, Local, Title, Lends string
		Host, Backend, Keep, Deploy, Single                bool
	}
	if r.Method != "POST" || json.NewDecoder(io.LimitReader(r.Body, 1<<16)).Decode(&in) != nil {
		http.Error(w, "not from the app", http.StatusForbidden)
		return
	}
	if in.Keep { // the same one, now with its backend
		k, err := h.Get(r.Context(), id)
		if err == nil {
			t := k.now.to
			t.Backend = in.Backend
			if err = k.Show(r.Context(), t); err == nil {
				err = connect.Save(h.name(id), t)
			}
		}
		reply(w, map[string]string{"id": id}, err)
		return
	}
	var t connect.To
	var err error
	word := strings.TrimSpace(in.Code)
	if in.Single {
		word = h.Single
	}
	switch {
	case in.Single:
		t, err = connect.Inside(word)
	case in.Local != "":
		t, err = connect.Local(in.Local)
	case strings.HasPrefix(word, "app1."):
		if t, err = connect.Decode(word); err == nil && in.Account != "" {
			t.Account = in.Account
		}
		if err == nil && h.Preset.Repo != "" && !strings.EqualFold(t.Repo, h.Preset.Repo) {
			err = errors.New("code: of another app")
		}
	case h.Preset.Repo != "": // the program knows its repository: only the key is asked for
		t = h.Preset
		if v := word + strings.TrimSpace(in.Token); v != "" {
			t.Token = v
		}
		t.Host = in.Host
	default:
		if in.Address == "" {
			in.Address = word
		}
		if t, err = connect.Address(in.Address); err == nil {
			t.Token, t.Host, t.Deploy, t.Account = strings.TrimSpace(in.Token), in.Host, in.Deploy, in.Account
			if t.Site != "" {
				t.Lends = in.Lends
			}
		}
	}
	if err != nil {
		reply(w, nil, &github.Error{Code: 400, Text: err.Error()})
		return
	}
	id, err = h.add(r.Context(), t, in.Title)
	reply(w, map[string]string{"id": id}, err)
}
