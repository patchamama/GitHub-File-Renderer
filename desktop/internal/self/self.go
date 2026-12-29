// Package self copies the program with an app inside, and replaces it with a newer version.
package self

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/quiet"
)

// Version is set when the release is built.
var Version, Date = "0.0.0", ""

// Releases is where the versions are; a variable for the tests.
var Releases = "https://api.github.com/repos/patchamama/GitHub-File-Renderer/releases/latest"

var program = func() (string, error) {
	p, err := os.Executable()
	if err == nil {
		p, err = filepath.EvalSymlinks(p)
	}
	return p, err
}

// bundle is the .app of macOS the program is in, or "".
func bundle(exe string) string {
	if i := strings.Index(exe, ".app/Contents/MacOS/"); runtime.GOOS == "darwin" && i > 0 {
		return exe[:i+4]
	}
	return ""
}

// fileName makes a title safe for every system.
func fileName(s string) string {
	s = strings.TrimSpace(strings.Map(func(r rune) rune {
		if r < 32 || strings.ContainsRune(`<>:"/\|?*`, r) {
			return -1
		}
		return r
	}, s))
	if s = strings.Trim(s, ". "); s == "" {
		return "App"
	}
	if r := []rune(s); len(r) > 60 {
		s = strings.TrimSpace(string(r[:60]))
	}
	return s
}

func free(dir, name, ext string) string {
	at := filepath.Join(dir, name+ext)
	for i := 2; ; i++ {
		if _, err := os.Lstat(at); errors.Is(err, os.ErrNotExist) {
			return at
		}
		at = filepath.Join(dir, name+" "+strconv.Itoa(i)+ext)
	}
}

// Desk is where a new program is put: the desktop, or beside this one.
func Desk() string {
	if home, err := os.UserHomeDir(); err == nil {
		for _, d := range []string{os.Getenv("OneDrive"), home} {
			if d == "" {
				continue
			}
			for _, n := range []string{"Desktop", "Escritorio", "Schreibtisch"} {
				if s, err := os.Stat(filepath.Join(d, n)); err == nil && s.IsDir() {
					return filepath.Join(d, n)
				}
			}
		}
	}
	exe, _ := program()
	if b := bundle(exe); b != "" {
		return filepath.Dir(b)
	}
	return filepath.Dir(exe)
}

// Copy writes this program once more, with a as its only app, and gives the place.
func Copy(a config.App, dir string) (string, error) {
	load, err := config.Pack(a, nil)
	if err != nil {
		return "", err
	}
	exe, err := program()
	if err != nil {
		return "", err
	}
	name := fileName(a.Title)
	if b := bundle(exe); b != "" {
		at := free(dir, name, ".app")
		if err := os.CopyFS(at, os.DirFS(b)); err != nil {
			return "", err
		}
		os.Chmod(filepath.Join(at, "Contents/MacOS", filepath.Base(exe)), 0o755)
		os.MkdirAll(filepath.Join(at, "Contents/Resources"), 0o755)
		return at, os.WriteFile(filepath.Join(at, "Contents/Resources/app.dat"), load, 0o644)
	}
	b, err := os.ReadFile(exe)
	if err != nil {
		return "", err
	}
	at := free(dir, name, filepath.Ext(exe))
	return at, os.WriteFile(at, append(config.Bare(b), load...), 0o755)
}

// News is a version newer than this one.
type News struct {
	Version string `json:"version"`
	Notes   string `json:"notes"`
	Page    string `json:"page"`
	assets  map[string]string
}

func fetch(ctx context.Context, address string, most int64) ([]byte, error) {
	r, err := http.NewRequestWithContext(ctx, "GET", address, nil)
	if err != nil {
		return nil, err
	}
	r.Header.Set("User-Agent", "github-file-renderer")
	res, err := http.DefaultClient.Do(r)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("the page of the versions answered %d", res.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(res.Body, most+1))
	if err == nil && int64(len(b)) > most {
		err = errors.New("too big")
	}
	return b, err
}

func newer(a, b string) bool {
	x, y := strings.Split(strings.TrimPrefix(a, "v"), "."), strings.Split(strings.TrimPrefix(b, "v"), ".")
	for i := range 3 {
		var n, m int
		if i < len(x) {
			n, _ = strconv.Atoi(x[i])
		}
		if i < len(y) {
			m, _ = strconv.Atoi(y[i])
		}
		if n != m {
			return n > m
		}
	}
	return false
}

// Check asks for the latest version; nil when this is it.
func Check(ctx context.Context) (*News, error) {
	b, err := fetch(ctx, Releases, 4<<20)
	if err != nil {
		return nil, err
	}
	var d struct {
		Tag    string `json:"tag_name"`
		Body   string
		URL    string `json:"html_url"`
		Assets []struct {
			Name string
			URL  string `json:"browser_download_url"`
		}
	}
	if err := json.Unmarshal(b, &d); err != nil {
		return nil, err
	}
	if !newer(d.Tag, Version) {
		return nil, nil
	}
	n := &News{Version: strings.TrimPrefix(d.Tag, "v"), Notes: d.Body, Page: d.URL, assets: map[string]string{}}
	for _, a := range d.Assets {
		n.assets[a.Name] = a.URL
	}
	return n, nil
}

// Update puts the new version in the place of this one, with the app it carries. The old one stays until the next start,
// because Windows does not let go of a program that runs.
func Update(ctx context.Context, n *News) error {
	name := "apps-" + strings.Replace(runtime.GOOS, "darwin", "macos", 1) + "-" + runtime.GOARCH + ".zip"
	if runtime.GOOS == "linux" {
		name = strings.TrimSuffix(name, ".zip") + ".tar.gz"
	}
	if n.assets[name] == "" || n.assets["SHA256SUMS.txt"] == "" {
		return errors.New("that version has no program for this computer")
	}
	sums, err := fetch(ctx, n.assets["SHA256SUMS.txt"], 1<<20)
	if err != nil {
		return err
	}
	b, err := fetch(ctx, n.assets[name], 200<<20)
	if err != nil {
		return err
	}
	h := sha256.Sum256(b)
	ok := false
	for _, l := range strings.Split(string(sums), "\n") {
		if f := strings.Fields(l); len(f) == 2 && strings.TrimPrefix(f[1], "*") == name {
			ok = f[0] == hex.EncodeToString(h[:])
		}
	}
	if !ok {
		return errors.New("the download is damaged")
	}
	fresh, err := inside(b)
	if err != nil {
		return err
	}
	exe, err := program()
	if err != nil {
		return err
	}
	if bundle(exe) == "" {
		old, err := os.ReadFile(exe)
		if err != nil {
			return err
		}
		fresh = append(fresh, old[len(config.Bare(old)):]...)
	}
	return replace(exe, fresh)
}

func replace(exe string, b []byte) error {
	if err := os.WriteFile(exe+".new", b, 0o755); err != nil {
		return err
	}
	os.Remove(exe + ".old")
	if err := os.Rename(exe, exe+".old"); err != nil {
		return err
	}
	if err := os.Rename(exe+".new", exe); err != nil {
		os.Rename(exe+".old", exe)
		return err
	}
	return nil
}

// inside finds the program in the file of a release.
func inside(b []byte) ([]byte, error) {
	want := func(n string) bool {
		n = strings.ToLower(path.Base(n))
		return n == "apps.exe" || n == "apps"
	}
	if z, err := zip.NewReader(bytes.NewReader(b), int64(len(b))); err == nil {
		for _, f := range z.File {
			if want(f.Name) && !f.FileInfo().IsDir() {
				r, err := f.Open()
				if err != nil {
					return nil, err
				}
				defer r.Close()
				return io.ReadAll(io.LimitReader(r, 300<<20))
			}
		}
		return nil, errors.New("no program inside")
	}
	g, err := gzip.NewReader(bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	for t := tar.NewReader(g); ; {
		f, err := t.Next()
		if err != nil {
			return nil, errors.New("no program inside")
		}
		if want(f.Name) && f.Typeflag == tar.TypeReg {
			return io.ReadAll(io.LimitReader(t, 300<<20))
		}
	}
}

// Resume is how the new version knows that the window is open already: it goes on at the same address with the same key.
const Resume = "APPS_RESUME"

// Restart starts the program again and ends this one.
func Restart(key string) error {
	exe, err := program()
	if err != nil {
		return err
	}
	c := quiet.Hide(exec.Command(exe, os.Args[1:]...))
	c.Env = append(os.Environ(), Resume+"="+key)
	if err := c.Start(); err != nil {
		return err
	}
	os.Exit(0)
	return nil
}

// Clean removes what an update left.
func Clean() {
	if exe, err := program(); err == nil {
		for range 5 {
			if err := os.Remove(exe + ".old"); err == nil || errors.Is(err, os.ErrNotExist) {
				return
			}
			time.Sleep(time.Second)
		}
	}
}
