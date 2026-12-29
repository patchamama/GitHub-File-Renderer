// Package config holds what a generated app knows: which file to open, with which access, and until when.
package config

import (
	"archive/zip"
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"time"
)

// App is the configuration of one generated app.
type App struct {
	ID      string `json:"id"` // stable: decides the local port and the folder of the cache
	Title   string `json:"title"`
	Repo    string `json:"repo,omitempty"`    // owner/name; empty when the content travels inside the app
	Ref     string `json:"ref,omitempty"`     // branch, tag or commit
	Entry   string `json:"entry"`             // file opened at the start
	Token   string `json:"token,omitempty"`   // only for apps that read a private repository while they run
	Ask     bool   `json:"ask,omitempty"`     // the person types the key the first time; the app carries none
	Browse  bool   `json:"browse"`            // may the person walk through the folders and open other repositories?
	Lang    string `json:"lang,omitempty"`    // en, es, de; empty follows the system
	Expires string `json:"expires,omitempty"` // YYYY-MM-DD, the last day it works; empty never
	Open    string `json:"open,omitempty"`    // code of the only app of a copy of the program (connect.Code)
	Bundled bool   `json:"bundled"`           // the files are inside
}

var (
	repoName = regexp.MustCompile(`^[A-Za-z0-9-]{1,39}/[A-Za-z0-9._-]{1,100}$`)
	appID    = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,49}$`)
)

// Check tells what is wrong with a configuration.
func (a App) Check() error {
	switch {
	case !appID.MatchString(a.ID):
		return errors.New("id: use small letters, digits and hyphens")
	case a.Title == "":
		return errors.New("title: missing")
	case a.Open != "":
		return nil
	case !a.Bundled && !repoName.MatchString(a.Repo):
		return errors.New("repo: expected owner/name")
	case a.Entry == "" && !a.Browse:
		return errors.New("entry: choose the file to open")
	}
	if a.Expires != "" {
		if _, err := time.Parse(time.DateOnly, a.Expires); err != nil {
			return errors.New("expires: expected YYYY-MM-DD")
		}
	}
	return nil
}

// Name says whether an id can name the folders of an app.
func Name(id string) bool { return appID.MatchString(id) }

// Expired is true from the day after Expires on.
func (a App) Expired(now time.Time) bool {
	day, err := time.ParseInLocation(time.DateOnly, a.Expires, now.Location())
	return a.Expires != "" && (err != nil || !now.Before(day.AddDate(0, 0, 1)))
}

// The payload goes after the end of the program: sealed data, its length (8 bytes) and this mark.
const mark = "GBAGAPP1"

// The key travels in the program. It keeps the repository name and the token out of sight of a casual look; it does NOT
// protect them from somebody who takes the program apart. The README says so, and why such a token must be read-only.
func seal(salt []byte) (cipher.AEAD, error) {
	k := sha256.Sum256(append([]byte("github-file-renderer/payload/1"), salt...))
	b, err := aes.NewCipher(k[:])
	if err != nil {
		return nil, err
	}
	return cipher.NewGCM(b)
}

// Pack returns the payload of an app: its configuration and, when bundled, its files.
func Pack(a App, files map[string][]byte) ([]byte, error) {
	if err := a.Check(); err != nil {
		return nil, err
	}
	var plain bytes.Buffer
	z := zip.NewWriter(&plain)
	text, err := json.Marshal(a)
	if err != nil {
		return nil, err
	}
	all := map[string][]byte{"config.json": text}
	for n, b := range files {
		all["files/"+n] = b
	}
	for n, b := range all {
		w, err := z.Create(n)
		if err != nil {
			return nil, err
		}
		if _, err = w.Write(b); err != nil {
			return nil, err
		}
	}
	if err := z.Close(); err != nil {
		return nil, err
	}
	salt := make([]byte, 28) // 16 of the key and 12 of the nonce
	if _, err := rand.Read(salt); err != nil {
		return nil, err
	}
	g, err := seal(salt[:16])
	if err != nil {
		return nil, err
	}
	out := g.Seal(salt, salt[16:], plain.Bytes(), nil)
	out = binary.BigEndian.AppendUint64(out, uint64(len(out)))
	return append(out, mark...), nil
}

// Bare gives a program without its payload.
func Bare(data []byte) []byte {
	n := len(data) - len(mark)
	if n < 8 || string(data[n:]) != mark {
		return data
	}
	if size := binary.BigEndian.Uint64(data[n-8 : n]); size <= uint64(n-8) {
		return data[: n-8-int(size) : n-8-int(size)]
	}
	return data
}

// Unpack reads a payload from the end of data.
func Unpack(data []byte) (App, *zip.Reader, error) {
	var a App
	n := len(data) - len(mark)
	if n < 8 || string(data[n:]) != mark {
		return a, nil, os.ErrNotExist
	}
	size := binary.BigEndian.Uint64(data[n-8 : n])
	if size < 28 || size > uint64(n-8) {
		return a, nil, errors.New("the content of the app is damaged")
	}
	body := data[n-8-int(size) : n-8]
	g, err := seal(body[:16])
	if err != nil {
		return a, nil, err
	}
	plain, err := g.Open(nil, body[16:28], body[28:], nil)
	if err != nil {
		return a, nil, errors.New("the content of the app is damaged")
	}
	z, err := zip.NewReader(bytes.NewReader(plain), int64(len(plain)))
	if err != nil {
		return a, nil, err
	}
	f, err := z.Open("config.json")
	if err != nil {
		return a, nil, err
	}
	defer f.Close()
	if err = json.NewDecoder(f).Decode(&a); err != nil {
		return a, nil, err
	}
	return a, z, a.Check()
}

// Load finds the configuration of the running program: inside it, in the resources of a macOS app, or in an
// app.config.json next to it.
func Load() (App, *zip.Reader, error) {
	exe, err := os.Executable()
	if err != nil {
		return App{}, nil, err
	}
	if exe, err = filepath.EvalSymlinks(exe); err != nil {
		return App{}, nil, err
	}
	places := []string{exe}
	if runtime.GOOS == "darwin" { // a signed program cannot carry anything after its end
		places = []string{filepath.Join(filepath.Dir(exe), "..", "Resources", "app.dat"), exe}
	}
	for _, p := range places {
		tail, err := readTail(p)
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return App{}, nil, err
		}
		return Unpack(tail)
	}
	text, err := os.ReadFile(filepath.Join(filepath.Dir(exe), "app.config.json"))
	if err != nil {
		return App{}, nil, os.ErrNotExist
	}
	var a App
	if err := json.Unmarshal(text, &a); err != nil {
		return a, nil, fmt.Errorf("app.config.json: %w", err)
	}
	return a, nil, a.Check()
}

func readTail(path string) ([]byte, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	end, err := f.Seek(-int64(8+len(mark)), io.SeekEnd)
	if err != nil {
		return nil, os.ErrNotExist
	}
	foot := make([]byte, 8+len(mark))
	if _, err := io.ReadFull(f, foot); err != nil {
		return nil, err
	}
	if string(foot[8:]) != mark {
		return nil, os.ErrNotExist
	}
	size := binary.BigEndian.Uint64(foot[:8])
	if size > uint64(end) {
		return nil, errors.New("the content of the app is damaged")
	}
	if _, err := f.Seek(end-int64(size), io.SeekStart); err != nil {
		return nil, err
	}
	return io.ReadAll(f)
}
