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
	Deploy  bool   `json:"-"`                 // find first what the repository has published (GitHub Pages)
	Backend bool   `json:"backend,omitempty"` // the person allowed the program of this repository to run
}

var (
	name = regexp.MustCompile(`^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$`)
	ref  = regexp.MustCompile(`^[A-Za-z0-9._/-]{0,200}$`)
)

// Check tells what is wrong.
func (t To) Check() error {
	switch {
	case !name.MatchString(t.Repo) || strings.HasSuffix(t.Repo, "/..") || strings.HasSuffix(t.Repo, "/."):
		return errors.New("repo: expected owner/name or its address")
	case !ref.MatchString(t.Ref) || strings.Contains(t.Ref, ".."):
		return errors.New("ref: not a branch")
	case t.Path != "" && !filepath.IsLocal(filepath.FromSlash(t.Path)):
		return errors.New("path: must be inside the repository")
	}
	return nil
}

// Address reads what a person pastes: owner/name, or an address of github.com with its branch and path.
func Address(s string) (To, error) {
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
	t.Host, t.Backend = false, false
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
	t.Host, t.Backend = false, false // these are decided on the computer where it is used
	return t, t.Check()
}

// ID names an app by what it opens: the same one asked for twice is one.
func (t To) ID() string {
	h := sha256.Sum256([]byte(strings.ToLower(t.Repo) + "\n" + t.Ref + "\n" + t.Path))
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
