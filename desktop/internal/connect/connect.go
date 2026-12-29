// Package connect remembers which repository an app shows and the key to read it, on this computer and for this person only.
package connect

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"github-file-renderer/internal/place"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// To is a repository with what is needed to open it.
type To struct {
	Repo    string `json:"repo"`              // owner/name
	Ref     string `json:"ref,omitempty"`     // branch, tag or commit; empty: the main branch
	Path    string `json:"path,omitempty"`    // folder of the app or the file to open; empty: what app.json says, or index.html
	Token   string `json:"token,omitempty"`   // a fine-grained token that only reads this repository is enough
	Host    bool   `json:"host,omitempty"`    // no token of its own: the session of the GitHub CLI or GITHUB_TOKEN of this computer
	Account string `json:"account,omitempty"` // no key of its own: that of an account of the person, on this device only
	Private bool   `json:"private,omitempty"`
	Site    string `json:"site,omitempty"`    // a website that is already published, in place of a repository
	Lends   string `json:"lends,omitempty"`   // owner/name/folder of the account, which the website may read through the program; it never sees the key
	Local   string `json:"local,omitempty"`   // a folder of this computer in place of a repository
	Deploy  bool   `json:"-"`                 // find first what the repository has published (GitHub Pages)
	Backend bool   `json:"backend,omitempty"` // the person allowed the program of this repository to run
}

var (
	name = regexp.MustCompile(`^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$`)
	ref  = regexp.MustCompile(`^[A-Za-z0-9._/-]{0,200}$`)
)

// Check tells what is wrong.
func (t To) Check() error {
	if t.Site != "" {
		u, err := url.Parse(t.Site)
		if err != nil || u.Scheme != "https" || u.User != nil || !strings.Contains(u.Hostname(), ".") {
			return errors.New("site: expected https://")
		}
		if p := strings.SplitN(t.Lends, "/", 3); t.Lends != "" && (t.Account == "" || len(p) != 3 || !name.MatchString(p[0]+"/"+p[1]) || !filepath.IsLocal(filepath.FromSlash(p[2]))) {
			return errors.New("lends: expected owner/name/folder and its account")
		}
		return nil
	}
	switch {
	case t.Local != "" && !filepath.IsAbs(t.Local):
		return errors.New("local: expected a whole path")
	case !name.MatchString(t.Repo) || strings.HasSuffix(t.Repo, "/..") || strings.HasSuffix(t.Repo, "/."):
		return errors.New("repo: expected owner/name or its address")
	case !ref.MatchString(t.Ref) || strings.Contains(t.Ref, ".."):
		return errors.New("ref: not a branch")
	case t.Path != "" && !filepath.IsLocal(filepath.FromSlash(t.Path)):
		return errors.New("path: must be inside the repository")
	}
	return nil
}

var bare = regexp.MustCompile(`(?i)^[a-z0-9-]+(\.[a-z0-9-]+)+(/|$)`)

// Address reads what a person pastes: owner/name, or an address of github.com with its branch and path.
func Address(s string) (To, error) {
	s = strings.TrimSpace(s)
	if bare.MatchString(s) { // an address without its beginning: no owner has a dot in the name
		s = "https://" + s
	}
	if u, err := url.Parse(s); err == nil && strings.HasPrefix(u.Scheme, "http") && !strings.EqualFold(strings.TrimPrefix(strings.ToLower(u.Host), "www."), "github.com") {
		t := To{Site: s}
		return t, t.Check()
	}
	s = strings.TrimSuffix(strings.TrimSpace(s), "/")
	if u, err := url.Parse(s); err == nil && u.Host != "" {
		if u.Host != "github.com" && u.Host != "www.github.com" {
			return To{}, errors.New("repo: only addresses of github.com")
		}
		s = strings.Trim(u.Path, "/")
	}
	p := strings.SplitN(s, "/", 5)
	if len(p) < 2 {
		return To{}, errors.New("repo: expected owner/name or its address")
	}
	t := To{Repo: p[0] + "/" + strings.TrimSuffix(p[1], ".git")}
	if len(p) > 3 && (p[2] == "tree" || p[2] == "blob") {
		t.Ref = p[3]
		if len(p) == 5 {
			t.Path = p[4]
		}
	}
	return t, t.Check()
}

const prefix = "app1."

// Code puts everything in one word that can be sent to somebody: whoever has it can read the repository.
func Code(t To) string {
	t.Host, t.Backend, t.Account, t.Private, t.Lends = false, false, "", false, ""
	b, _ := json.Marshal(t)
	return prefix + base64.RawURLEncoding.EncodeToString(b)
}

// Decode reads a code.
func Decode(s string) (To, error) {
	var t To
	rest, ok := strings.CutPrefix(strings.TrimSpace(s), prefix)
	b, err := base64.RawURLEncoding.DecodeString(rest)
	if !ok || err != nil || json.Unmarshal(b, &t) != nil {
		return t, errors.New("code: not a code of an app")
	}
	t.Local, t.Host, t.Backend, t.Account, t.Private, t.Lends = "", false, false, "", false, "" // these are decided on the computer where it is used
	return t, t.Check()
}

var unsafe = regexp.MustCompile(`[^A-Za-z0-9._-]+`)

// Folder on this computer, or a page in it, as something to open. The pages beside it can be reached too.
func Local(at string) (To, error) {
	at, err := filepath.Abs(strings.Trim(strings.TrimSpace(at), `"`))
	if err != nil {
		return To{}, err
	}
	s, err := os.Stat(at)
	if err != nil {
		return To{}, errors.New("there is nothing there")
	}
	t := To{Local: at, Ref: "local"}
	if !s.IsDir() {
		t.Local, t.Path = filepath.Split(at)
	}
	n := strings.Trim(unsafe.ReplaceAllString(filepath.Base(t.Local), "-"), "-.")
	if n == "" {
		n = "folder"
	}
	t.Repo = "local/" + n[:min(len(n), 90)]
	return t, t.Check()
}

// Inside reads the code that travels in a copy of the program, which may be of a folder of this computer.
func Inside(s string) (To, error) {
	t, err := Decode(s)
	if b, bad := base64.RawURLEncoding.DecodeString(strings.TrimPrefix(s, prefix)); bad == nil && err == nil {
		var all To
		json.Unmarshal(b, &all)
		t.Local = all.Local
	}
	return t, err
}

// ID names an app by what it opens: the same one asked for twice is one.
func (t To) ID() string {
	h := sha256.Sum256([]byte(strings.ToLower(t.Repo) + "\n" + t.Ref + "\n" + t.Path + t.Local + t.Site))
	return hex.EncodeToString(h[:5])
}

// Folder is private to the person; unlike the cache nobody empties it.
func Folder(id string) string {
	base, err := place.Config()
	if err != nil {
		base = os.TempDir()
	}
	return filepath.Join(base, "github-file-renderer", id)
}

func file(id string) string { return filepath.Join(Folder(id), "connection.json") }

// Load gives the kept connection, or os.ErrNotExist.
func Load(id string) (To, error) {
	var t To
	b, err := os.ReadFile(file(id))
	if err != nil {
		return t, os.ErrNotExist
	}
	if json.Unmarshal(b, &t) != nil || t.Check() != nil {
		return To{}, os.ErrNotExist
	}
	return t, nil
}

// Save keeps it, readable only by this person.
func Save(id string, t To) error {
	if err := t.Check(); err != nil {
		return err
	}
	if err := os.MkdirAll(Folder(id), 0o700); err != nil {
		return err
	}
	b, err := json.Marshal(t)
	if err != nil {
		return err
	}
	return os.WriteFile(file(id), b, 0o600)
}

// Forget removes it.
func Forget(id string) error { return os.Remove(file(id)) }
