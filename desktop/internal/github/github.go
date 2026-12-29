// Package github reads repositories: public ones without an account, private ones with a token.
package github

import (
	"archive/tar"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"slices"
	"strings"
	"sync"
	"time"

	"github-file-renderer/internal/quiet"
)

// API and Raw are variables so that the tests can put a server of their own there.
var (
	API = "https://api.github.com"
	Raw = "https://raw.githubusercontent.com"
)

// Client reads with an optional token and keeps the files in an optional folder.
type Client struct {
	Token string
	Cache string
	Local string          // a folder of this computer in place of GitHub
	Clock func(time.Time) // told the date GitHub gives with every answer

	mu sync.RWMutex // of Token, which the generator changes while it runs

	last   sync.Mutex // of what follows
	commit map[string]seen
}

type seen struct {
	sha string
	at  time.Time
}

// Fresh is how long a branch is taken for unchanged.
var Fresh = 2 * time.Minute

// current gives the commit a branch is at, asked again after a while. Without a network it is the last one known, or "".
func (c *Client) current(ctx context.Context, repo, ref string) string {
	c.last.Lock()
	defer c.last.Unlock()
	k := repo + "\n" + ref
	had := c.commit[k]
	if time.Since(had.at) < Fresh {
		return had.sha
	}
	if c.commit == nil {
		c.commit = map[string]seen{}
	}
	ctx, stop := context.WithTimeout(ctx, 8*time.Second)
	defer stop()
	res, err := c.get(ctx, API+"/repos/"+escape(repo)+"/commits/"+url.PathEscape(ref), "application/vnd.github.sha", "")
	if err == nil {
		b, err := io.ReadAll(io.LimitReader(res.Body, 100))
		res.Body.Close()
		if err == nil {
			had.sha = strings.TrimSpace(string(b))
		}
	}
	var g *Error
	if err != nil && errors.As(err, &g) { // it answers, but not this: without a key only 60 times an hour. Then every file is asked for by itself
		had.sha = "?" + time.Now().String()
	}
	had.at = time.Now()
	c.commit[k] = had
	return had.sha
}

// SetToken changes the permission of the requests that follow.
func (c *Client) SetToken(t string) { c.mu.Lock(); c.Token = t; c.mu.Unlock() }

func (c *Client) token() string { c.mu.RLock(); defer c.mu.RUnlock(); return c.Token }

// Entry is a file or a folder of a repository.
type Entry struct {
	Path string `json:"path"`
	Dir  bool   `json:"dir"`
	Size int64  `json:"size"`
}

// Repo is a line of the list of repositories.
type Repo struct {
	Name    string `json:"full_name"`
	Private bool   `json:"private"`
	Branch  string `json:"default_branch"`
	About   string `json:"description"`
	Pushed  string `json:"pushed_at"`
	Pages   bool   `json:"has_pages"`
}

// Error is an answer of GitHub other than 200.
type Error struct {
	Code int
	Text string
}

func (e *Error) Error() string { return fmt.Sprintf("GitHub answered %d: %s", e.Code, e.Text) }

var web = &http.Client{Timeout: 10 * time.Minute, CheckRedirect: func(r *http.Request, via []*http.Request) error {
	if len(via) > 5 {
		return http.ErrUseLastResponse
	}
	if r.URL.Host != via[0].URL.Host { // the archive is on another computer, with its own permission in the address
		r.Header.Del("Authorization")
	}
	return nil
}}

func (c *Client) get(ctx context.Context, address, accept, etag string) (*http.Response, error) {
	r, err := http.NewRequestWithContext(ctx, "GET", address, nil)
	if err != nil {
		return nil, err
	}
	r.Header.Set("User-Agent", "github-browser-app")
	r.Header.Set("Accept", accept)
	if etag != "" {
		r.Header.Set("If-None-Match", etag)
	}
	if t := c.token(); t != "" {
		r.Header.Set("Authorization", "Bearer "+t)
	}
	res, err := web.Do(r)
	if err != nil {
		return nil, err
	}
	if d, err := http.ParseTime(res.Header.Get("Date")); err == nil && c.Clock != nil {
		c.Clock(d)
	}
	if res.StatusCode != 200 && !(etag != "" && res.StatusCode == 304) {
		defer res.Body.Close()
		var m struct{ Message string }
		b, _ := io.ReadAll(io.LimitReader(res.Body, 4096))
		if json.Unmarshal(b, &m) != nil {
			m.Message = http.StatusText(res.StatusCode)
		}
		return nil, &Error{res.StatusCode, m.Message}
	}
	return res, nil
}

func (c *Client) json(ctx context.Context, address string, into any) error {
	res, err := c.get(ctx, address, "application/vnd.github+json", "")
	if err != nil {
		return err
	}
	defer res.Body.Close()
	return json.NewDecoder(res.Body).Decode(into)
}

func escape(p string) string {
	parts := strings.Split(p, "/")
	for i := range parts {
		parts[i] = url.PathEscape(parts[i])
	}
	return strings.Join(parts, "/")
}

// User is the name of the account of the token.
func (c *Client) User(ctx context.Context) (string, error) {
	var u struct{ Login string }
	err := c.json(ctx, API+"/user", &u)
	return u.Login, err
}

// Repos lists what the account of the token can read, the latest first.
func (c *Client) Repos(ctx context.Context) ([]Repo, error) {
	all := []Repo{}
	for page := 1; page <= 10; page++ {
		var some []Repo
		if err := c.json(ctx, fmt.Sprintf("%s/user/repos?per_page=100&sort=pushed&page=%d", API, page), &some); err != nil {
			return nil, err
		}
		all = append(all, some...)
		if len(some) < 100 {
			break
		}
	}
	return all, nil
}

// Repo describes one repository.
func (c *Client) Repo(ctx context.Context, name string) (Repo, error) {
	if c.Local != "" {
		return Repo{Name: name, Branch: "local"}, nil
	}
	var r Repo
	return r, c.json(ctx, API+"/repos/"+escape(name), &r)
}

// List names the files of a folder, with their sizes.
func (c *Client) List(ctx context.Context, repo, folder string) ([]Entry, error) {
	var some []struct {
		Name, Type string
		Size       int64
	}
	if err := c.json(ctx, API+"/repos/"+escape(repo)+"/contents/"+escape(folder), &some); err != nil {
		return nil, err
	}
	out := []Entry{}
	for _, e := range some {
		out = append(out, Entry{Path: e.Name, Dir: e.Type == "dir", Size: e.Size})
	}
	return out, nil
}

// Pages tells which branch and folder a repository publishes; empty when a workflow does it.
func (c *Client) Pages(ctx context.Context, name string) (branch, dir string, err error) {
	var p struct {
		Build  string `json:"build_type"`
		Source struct{ Branch, Path string }
	}
	if err = c.json(ctx, API+"/repos/"+escape(name)+"/pages", &p); err != nil || p.Build == "workflow" {
		return "", "", err
	}
	return p.Source.Branch, strings.Trim(p.Source.Path, "/"), nil
}

// Tree lists every file and folder; short is true when GitHub left some out.
func (c *Client) Tree(ctx context.Context, repo, ref string) (entries []Entry, short bool, err error) {
	if c.Local != "" {
		err = filepath.WalkDir(c.Local, func(p string, d fs.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			if len(entries) >= 20000 {
				short = true
				return filepath.SkipAll
			}
			if rel, err := filepath.Rel(c.Local, p); err == nil && rel != "." {
				entries = append(entries, Entry{Path: filepath.ToSlash(rel), Dir: d.IsDir()})
			}
			return nil
		})
		return entries, short, err
	}
	var t struct {
		Truncated bool
		Tree      []struct {
			Path, Type string
			Size       int64
		}
	}
	if err = c.json(ctx, API+"/repos/"+escape(repo)+"/git/trees/"+url.PathEscape(ref)+"?recursive=1", &t); err != nil {
		return nil, false, err
	}
	for _, e := range t.Tree {
		if e.Type != "commit" { // another repository inside this one
			entries = append(entries, Entry{e.Path, e.Type == "tree", e.Size})
		}
	}
	return entries, t.Truncated, nil
}

// File reads a file. The folder of the cache answers while the branch has not moved; after that GitHub is asked whether the
// file changed, and without a network the kept one is good enough.
func (c *Client) File(ctx context.Context, repo, ref, path string) ([]byte, error) {
	if c.Local != "" {
		return c.local(path)
	}
	keep, now, kept, etag := "", "", []byte(nil), ""
	if c.Cache != "" {
		h := sha256.Sum256([]byte(repo + "\n" + ref + "\n" + path))
		keep = filepath.Join(c.Cache, hex.EncodeToString(h[:]))
		now = c.current(ctx, repo, ref)
		if b, err := os.ReadFile(keep); err == nil {
			note, _ := os.ReadFile(keep + ".from")
			at, tag, _ := strings.Cut(string(note), "\n")
			if now == "" || at == now {
				return b, nil
			}
			kept, etag = b, tag
		}
	}
	address := Raw + "/" + escape(repo) + "/" + escape(ref) + "/" + escape(path)
	if c.token() != "" {
		address = API + "/repos/" + escape(repo) + "/contents/" + escape(path) + "?ref=" + url.QueryEscape(ref)
	}
	res, err := c.get(ctx, address, "application/vnd.github.raw+json", etag)
	if err != nil {
		var g *Error
		if kept != nil && !errors.As(err, &g) { // no network
			return kept, nil
		}
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode == 304 {
		os.WriteFile(keep+".from", []byte(now+"\n"+etag), 0o600)
		return kept, nil
	}
	b, err := io.ReadAll(res.Body)
	if err != nil {
		return nil, err
	}
	if keep != "" && os.MkdirAll(c.Cache, 0o700) == nil {
		if part := keep + ".part"; os.WriteFile(part, b, 0o600) == nil {
			os.Remove(keep + ".from") // if it stops here the file is asked for again, never taken for another version
			if os.Rename(part, keep) == nil {
				os.WriteFile(keep+".from", []byte(now+"\n"+res.Header.Get("ETag")), 0o600)
			}
		}
	}
	return b, nil
}

// Fetch reads a file without keeping it: whoever asks keeps it in another way.
func (c *Client) Fetch(ctx context.Context, repo, ref, path string) ([]byte, error) {
	return (&Client{Token: c.token(), Clock: c.Clock}).File(ctx, repo, ref, path)
}

// Archive reads the whole repository at once and keeps the files want accepts.
func (c *Client) Archive(ctx context.Context, repo, ref string, want func(string) bool, tick func(files int, bytes int64)) (map[string][]byte, error) {
	res, err := c.get(ctx, API+"/repos/"+escape(repo)+"/tarball/"+escape(ref), "application/vnd.github+json", "")
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	z, err := gzip.NewReader(res.Body)
	if err != nil {
		return nil, err
	}
	files, total := map[string][]byte{}, int64(0)
	for t := tar.NewReader(z); ; {
		h, err := t.Next()
		if err == io.EOF {
			return files, nil
		}
		if err != nil {
			return nil, err
		}
		_, name, ok := strings.Cut(h.Name, "/") // the first folder is the name of the repository and its commit
		if h.Typeflag != tar.TypeReg || !ok || !filepath.IsLocal(name) || !want(name) {
			continue
		}
		b, err := io.ReadAll(t)
		if err != nil {
			return nil, err
		}
		files[name] = b
		total += int64(len(b))
		if tick != nil {
			tick(len(files), total)
		}
	}
}

// local reads from the folder of this computer and never from outside it, not even through a link.
func (c *Client) local(name string) ([]byte, error) {
	r, err := os.OpenRoot(c.Local)
	if err != nil {
		return nil, &Error{404, "Not Found"}
	}
	defer r.Close()
	f, err := r.Open(filepath.FromSlash(name))
	if err != nil {
		return nil, &Error{404, "Not Found"}
	}
	defer f.Close()
	if s, err := f.Stat(); err != nil || !s.Mode().IsRegular() {
		return nil, &Error{404, "Not Found"}
	}
	return io.ReadAll(f)
}

// Search looks for repositories by name in all of GitHub.
func (c *Client) Search(ctx context.Context, word string) ([]Repo, error) {
	var d struct{ Items []Repo }
	if word == "" {
		return []Repo{}, nil
	}
	if strings.Contains(word, "/") && !strings.Contains(word, " ") { // owner/name
		if r, err := c.Repo(ctx, word); err == nil {
			return []Repo{r}, nil
		}
		word = strings.Replace(word, "/", " ", 1)
	}
	err := c.json(ctx, API+"/search/repositories?per_page=50&q="+url.QueryEscape(word+" in:name"), &d)
	return d.Items, err
}

// HostTokens gives the access Git and the GitHub CLI have on this computer, one for each account. With asking they may show
// their own window to sign in; without it they only say what they have.
func HostTokens(ctx context.Context, asking bool) []string {
	var out []string
	add := func(t string) {
		if t = strings.TrimSpace(t); t != "" && !slices.Contains(out, t) {
			out = append(out, t)
		}
	}
	if t, err := HostToken(ctx); err == nil {
		add(t)
	}
	users := []string{}
	short, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	if b, err := quiet.Hide(exec.CommandContext(short, "git", "credential-manager", "github", "list")).Output(); err == nil {
		users = append(users, strings.Fields(string(b))...)
	}
	for _, u := range users {
		add(gitToken(ctx, u, false))
	}
	if len(users) == 0 {
		add(gitToken(ctx, "", asking && len(out) == 0))
	}
	return out
}

var cliUser = regexp.MustCompile(`(?m)^github\.com:\s*\n(?:[ \t]+.*\n)*?[ \t]+user:[ \t]*["']?([A-Za-z0-9-]{1,39})\b`)

// HostUsers names the accounts this computer has, without reading any key.
func HostUsers(ctx context.Context) []string {
	ctx, stop := context.WithTimeout(ctx, 8*time.Second)
	defer stop()
	if b, err := quiet.Hide(exec.CommandContext(ctx, "git", "credential-manager", "github", "list")).Output(); err == nil && len(strings.Fields(string(b))) > 0 {
		return strings.Fields(string(b))
	}
	if os.Getenv("GITHUB_TOKEN") != "" || os.Getenv("GH_TOKEN") != "" {
		return []string{"GitHub"}
	}
	base := os.Getenv("GH_CONFIG_DIR")
	if base == "" {
		d, _ := os.UserConfigDir()
		if base = filepath.Join(d, "gh"); runtime.GOOS == "windows" {
			base = filepath.Join(d, "GitHub CLI")
		} else if home, err := os.UserHomeDir(); err == nil && runtime.GOOS == "darwin" {
			base = filepath.Join(home, ".config", "gh")
		}
	}
	if b, err := os.ReadFile(filepath.Join(base, "hosts.yml")); err == nil && len(b) > 4 {
		if m := cliUser.FindSubmatch(b); m != nil {
			return []string{string(m[1])}
		}
		return []string{"GitHub CLI"}
	}
	return []string{}
}

// gitToken asks Git for the key it uses with GitHub.
func gitToken(ctx context.Context, user string, asking bool) string {
	limit := 15 * time.Second
	if asking {
		limit = 5 * time.Minute
	}
	ctx, stop := context.WithTimeout(ctx, limit)
	defer stop()
	c := quiet.Hide(exec.CommandContext(ctx, "git", "credential", "fill"))
	text := "protocol=https\nhost=github.com\n"
	if user != "" {
		text += "username=" + user + "\n"
	}
	c.Stdin = strings.NewReader(text + "\n")
	c.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0")
	if !asking {
		c.Env = append(c.Env, "GCM_INTERACTIVE=never", "GIT_ASKPASS=", "SSH_ASKPASS=")
	}
	b, err := c.Output()
	if err != nil {
		return ""
	}
	for _, l := range strings.Split(string(b), "\n") {
		if p, ok := strings.CutPrefix(strings.TrimSpace(l), "password="); ok {
			return p
		}
	}
	return ""
}

// HostToken is the access this computer already has: GITHUB_TOKEN, GH_TOKEN or the session of the GitHub CLI. Asked for only
// when the person chose it.
func HostToken(ctx context.Context) (string, error) {
	for _, n := range []string{"GITHUB_TOKEN", "GH_TOKEN"} {
		if t := strings.TrimSpace(os.Getenv(n)); t != "" {
			return t, nil
		}
	}
	return CLIToken(ctx)
}

// CLIToken asks the GitHub CLI of this computer for its session. Called only when the person presses the button for it.
func CLIToken(ctx context.Context) (string, error) {
	ctx, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	out, err := quiet.Hide(exec.CommandContext(ctx, "gh", "auth", "token")).Output()
	if err != nil {
		return "", fmt.Errorf("the GitHub CLI has no session here (gh auth login): %w", err)
	}
	return strings.TrimSpace(string(out)), nil
}
