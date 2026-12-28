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
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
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
	if res, err := c.get(ctx, API+"/repos/"+escape(repo)+"/commits/"+url.PathEscape(ref), "application/vnd.github.sha", ""); err == nil {
		b, err := io.ReadAll(io.LimitReader(res.Body, 100))
		res.Body.Close()
		if err == nil {
			had.sha = strings.TrimSpace(string(b))
		}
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
	var r Repo
	return r, c.json(ctx, API+"/repos/"+escape(name), &r)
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
