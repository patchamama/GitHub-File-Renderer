// Package build turns a configuration into programs for each platform.
package build

import (
	"archive/zip"
	"bytes"
	"compress/gzip"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"image"
	"image/color"
	"image/png"
	"io"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"
	"text/template"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/web"
)

// Platforms that can be asked for, in the order they are shown.
var Platforms = []string{"windows-amd64", "windows-arm64", "macos-arm64", "macos-amd64", "linux-amd64", "linux-arm64", "pwa", "android", "ios"}

// The runner compiled for each platform (scripts/build.sh writes them).
//
//go:embed all:runners
var runners embed.FS

//go:embed all:templates
var templates embed.FS

// Job is an app to generate.
type Job struct {
	App       config.App
	Files     map[string][]byte // the content, when it travels inside
	Icon      []byte            // PNG, or nil for a plain one
	Platforms []string
	Folder    string // where the results go
}

// Result is one generated file or folder.
type Result struct {
	Platform string `json:"platform"`
	Path     string `json:"path"`
	Size     int64  `json:"size"`
	Error    string `json:"error,omitempty"`
}

// Run generates every platform asked for; one that fails does not stop the others.
func Run(j Job, tick func(string)) ([]Result, error) {
	if err := j.App.Check(); err != nil {
		return nil, err
	}
	if j.App.Bundled && len(j.Files) == 0 {
		return nil, errors.New("there are no files to put inside")
	}
	if j.App.Bundled && j.App.Entry != "" && j.Files[j.App.Entry] == nil {
		return nil, fmt.Errorf("%s is not among the files put inside", j.App.Entry)
	}
	if j.App.Bundled {
		j.App.Token = "" // nothing is asked of GitHub any more
	}
	if err := os.MkdirAll(j.Folder, 0o755); err != nil {
		return nil, err
	}
	icon, err := icons(j.Icon)
	if err != nil {
		return nil, fmt.Errorf("icon: %w", err)
	}
	var out []Result
	for _, p := range j.Platforms {
		if tick != nil {
			tick(p)
		}
		at, err := one(j, p, icon)
		r := Result{Platform: p, Path: at}
		if err != nil {
			r.Error = err.Error()
		} else {
			r.Size = weigh(at)
		}
		out = append(out, r)
	}
	return out, nil
}

func one(j Job, platform string, icon map[int][]byte) (string, error) {
	system, arch, _ := strings.Cut(platform, "-")
	switch system {
	case "windows", "linux", "macos":
		program, err := Runner(platform)
		if err != nil {
			return "", err
		}
		payload, err := config.Pack(j.App, j.Files)
		if err != nil {
			return "", err
		}
		name := j.App.ID + "-" + platform
		if system == "macos" {
			at := filepath.Join(j.Folder, name+".zip")
			return at, macApp(at, j.App, program, payload, icon[512], arch)
		}
		if system == "windows" {
			name += ".exe"
		}
		at := filepath.Join(j.Folder, name)
		return at, os.WriteFile(at, append(program, payload...), 0o755)
	case "pwa", "android", "ios":
		if !j.App.Bundled {
			return "", errors.New("needs the content inside the app: a page or a phone app cannot keep a token to itself")
		}
		site, err := Site(j.App, j.Files, icon, platform == "pwa")
		if err != nil {
			return "", err
		}
		at := filepath.Join(j.Folder, j.App.ID+"-"+platform)
		if platform != "pwa" {
			return at, project(at, platform, j.App, site, icon)
		}
		if err := write(at, site); err != nil {
			return at, err
		}
		return at, zipTo(at+".zip", site)
	}
	return "", fmt.Errorf("unknown platform %q", platform)
}

// Runner gives the program of a platform without any content.
func Runner(platform string) ([]byte, error) {
	f, err := runners.Open("runners/" + platform + ".gz")
	if err != nil {
		return nil, errors.New("this generator was built without the program for " + platform + " (scripts/build.sh)")
	}
	defer f.Close()
	z, err := gzip.NewReader(f)
	if err != nil {
		return nil, err
	}
	return io.ReadAll(z)
}

func macApp(at string, a config.App, program, payload, icon []byte, arch string) error {
	plist, err := fill("macos/Info.plist", a, 0)
	if err != nil {
		return err
	}
	dir := strings.Map(func(r rune) rune {
		if strings.ContainsRune(`/\:*?"<>|`, r) {
			return '-'
		}
		return r
	}, a.Title) + ".app/Contents/"
	f, err := os.Create(at)
	if err != nil {
		return err
	}
	defer f.Close()
	z := zip.NewWriter(f)
	for _, e := range []struct {
		name string
		mode fs.FileMode
		data []byte
	}{{"Info.plist", 0o644, plist}, {"MacOS/runner", 0o755, program}, {"Resources/app.dat", 0o644, payload}, {"Resources/icon.icns", 0o644, icns(icon)}} {
		h := &zip.FileHeader{Name: dir + e.name, Method: zip.Deflate, Modified: time.Now()}
		h.SetMode(e.mode)
		w, err := z.CreateHeader(h)
		if err != nil {
			return err
		}
		if _, err := w.Write(e.data); err != nil {
			return err
		}
	}
	return z.Close()
}

// icns wraps a PNG of 512 pixels in the icon format of macOS.
func icns(p []byte) []byte {
	n := func(v int) []byte { return []byte{byte(v >> 24), byte(v >> 16), byte(v >> 8), byte(v)} }
	out := append([]byte("icns"), n(len(p)+16)...)
	out = append(append(out, "ic09"...), n(len(p)+8)...)
	return append(out, p...)
}

// Site is the app as a web page that works without a network: the content under app/, a start page, and the script that keeps
// everything in the device.
func Site(a config.App, files map[string][]byte, icon map[int][]byte, offline bool) (map[string][]byte, error) {
	site := map[string][]byte{"icon-192.png": icon[192], "icon-512.png": icon[512]}
	names := make([]string, 0, len(files))
	for n, b := range files {
		names = append(names, n)
		site["app/"+n] = b
	}
	sort.Strings(names)
	page := strings.HasSuffix(strings.ToLower(a.Entry), ".html") || strings.HasSuffix(strings.ToLower(a.Entry), ".htm")
	open := "view.html"
	if page && !a.Browse {
		open = "app/" + a.Entry
	} else { // Markdown, a picture or a folder: with the viewer around it
		err := fs.WalkDir(web.Files, ".", func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || strings.HasPrefix(p, "wizard") {
				return err
			}
			b, err := web.Files.ReadFile(p)
			if p == "index.html" {
				p = "view.html"
			}
			site[p] = b
			return err
		})
		if err != nil {
			return nil, err
		}
		cfg, err := json.Marshal(map[string]any{"title": a.Title, "entry": a.Entry, "browse": a.Browse, "lang": a.Lang, "expires": a.Expires, "files": names})
		if err != nil {
			return nil, err
		}
		site["app.config.json"] = cfg
	}
	manifest, err := json.MarshalIndent(map[string]any{
		"name": a.Title, "short_name": a.Title, "start_url": "./index.html", "scope": "./", "display": "standalone", "background_color": "#14171c", "theme_color": "#14171c",
		"icons": []map[string]string{{"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}}}, "", " ")
	if err != nil {
		return nil, err
	}
	site["manifest.webmanifest"] = manifest
	vars := map[string]any{"Title": html.EscapeString(a.Title), "Open": js(escape(open)), "Expires": js(a.Expires), "Offline": offline, "Lang": js(a.Lang)}
	if site["index.html"], err = fillWith("pwa/index.html", vars); err != nil {
		return nil, err
	}
	list := make([]string, 0, len(site))
	for n := range site {
		list = append(list, escape(n))
	}
	sort.Strings(list)
	text, err := json.Marshal(list)
	if err != nil {
		return nil, err
	}
	if !offline {
		return site, nil
	}
	vars["Files"], vars["Version"] = string(text), js(a.ID+"-"+time.Now().UTC().Format("20060102150405"))
	site["sw.js"], err = fillWith("pwa/sw.js", vars)
	return site, err
}

func escape(p string) string {
	r := strings.NewReplacer("%", "%25", " ", "%20", "#", "%23", "?", "%3F")
	return r.Replace(p)
}

func js(s string) string { b, _ := json.Marshal(s); return string(b) }

// project writes the sources of a phone app: Android Studio and Xcode turn them into what the shops and the phones accept.
func project(at, platform string, a config.App, site map[string][]byte, icon map[int][]byte) error {
	out := map[string][]byte{}
	err := fs.WalkDir(templates, "templates/"+platform, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		name := strings.TrimPrefix(p, "templates/")
		b, err := fill(name, a, len(site))
		out[strings.TrimPrefix(strings.TrimSuffix(name, ".txt"), platform+"/")] = b
		return err
	})
	if err != nil {
		return err
	}
	www := map[string]string{"android": "app/src/main/assets/www/", "ios": "App/www/"}[platform]
	for n, b := range site {
		out[www+n] = b
	}
	if platform == "android" {
		out["app/src/main/res/drawable/icon.png"] = icon[512]
	} else {
		out["App/Assets.xcassets/AppIcon.appiconset/icon.png"] = icon[1024]
		out["App/Assets.xcassets/AppIcon.appiconset/Contents.json"] = []byte(`{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}`)
		out["App/Assets.xcassets/Contents.json"] = []byte(`{"info":{"author":"xcode","version":1}}`)
	}
	return write(at, out)
}

func fill(name string, a config.App, files int) ([]byte, error) {
	return fillWith(name, map[string]any{"ID": a.ID, "Package": "app.generated." + strings.ReplaceAll("a-"+a.ID, "-", "_"), "Bundle": "app.generated." + a.ID, "Title": html.EscapeString(a.Title), "Expires": a.Expires, "Files": files})
}

func fillWith(name string, vars map[string]any) ([]byte, error) {
	b, err := templates.ReadFile("templates/" + name)
	if err != nil {
		if b, err = templates.ReadFile("templates/" + name + ".txt"); err != nil {
			return nil, err
		}
	}
	t, err := template.New(path.Base(name)).Delims("[[", "]]").Option("missingkey=error").Parse(string(b))
	if err != nil {
		return nil, err
	}
	var out bytes.Buffer
	err = t.Execute(&out, vars)
	return out.Bytes(), err
}

func write(at string, files map[string][]byte) error {
	if err := os.RemoveAll(at); err != nil { // a folder of ours, named after the app and the platform
		return err
	}
	for n, b := range files {
		if !filepath.IsLocal(filepath.FromSlash(n)) {
			return fmt.Errorf("%s: a name this computer does not accept", n)
		}
		f := filepath.Join(at, filepath.FromSlash(n))
		if err := os.MkdirAll(filepath.Dir(f), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(f, b, 0o644); err != nil {
			return err
		}
	}
	return nil
}

func zipTo(at string, files map[string][]byte) error {
	f, err := os.Create(at)
	if err != nil {
		return err
	}
	defer f.Close()
	z := zip.NewWriter(f)
	for n, b := range files {
		w, err := z.Create(n)
		if err != nil {
			return err
		}
		if _, err := w.Write(b); err != nil {
			return err
		}
	}
	return z.Close()
}

func weigh(at string) (n int64) {
	filepath.WalkDir(at, func(_ string, d fs.DirEntry, err error) error {
		if err == nil && !d.IsDir() {
			if i, err := d.Info(); err == nil {
				n += i.Size()
			}
		}
		return nil
	})
	return n
}

// icons gives the sizes the platforms ask for, from the picture of the person or a plain sign.
func icons(source []byte) (map[int][]byte, error) {
	var from image.Image
	if source != nil {
		cfg, err := png.DecodeConfig(bytes.NewReader(source))
		if err != nil {
			return nil, err
		}
		if cfg.Width > 4096 || cfg.Height > 4096 {
			return nil, errors.New("larger than 4096 pixels")
		}
		if from, err = png.Decode(bytes.NewReader(source)); err != nil {
			return nil, err
		}
	} else {
		plain := image.NewRGBA(image.Rect(0, 0, 64, 64))
		for y := range 64 {
			for x := range 64 {
				c := color.RGBA{20, 60, 110, 255}
				if x >= 16 && x < 48 && y >= 14 && y < 50 && !(x > 38 && y < 24) { // a sheet of paper with lines
					c = color.RGBA{240, 244, 250, 255}
					if y > 26 && y%6 < 2 && x > 20 && x < 44 {
						c = color.RGBA{90, 140, 210, 255}
					}
				}
				plain.SetRGBA(x, y, c)
			}
		}
		from = plain
	}
	out, b := map[int][]byte{}, from.Bounds()
	for _, size := range []int{192, 512, 1024} {
		to := image.NewRGBA(image.Rect(0, 0, size, size))
		for y := range size {
			for x := range size {
				to.Set(x, y, from.At(b.Min.X+x*b.Dx()/size, b.Min.Y+y*b.Dy()/size))
			}
		}
		var w bytes.Buffer
		if err := png.Encode(&w, to); err != nil {
			return nil, err
		}
		out[size] = w.Bytes()
	}
	return out, nil
}
