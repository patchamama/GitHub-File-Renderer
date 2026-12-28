// Package backend runs the small server a repository may bring for its page: a Python script with its requirements, in an
// environment of its own. It only runs after the person allowed it.
package backend

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github-file-renderer/internal/quiet"
)

// Spec is the part "backend" of app.json.
type Spec struct {
	Folder       string   `json:"folder"`       // folder of the repository with the scripts
	Run          string   `json:"run"`          // the script, inside the folder
	Requirements string   `json:"requirements"` // file for pip, inside the folder; may be empty
	Paths        []string `json:"paths"`        // addresses it answers, such as /api/
}

// Check tells what is wrong.
func (s Spec) Check() error {
	switch {
	case s.Folder == "" || !filepath.IsLocal(filepath.FromSlash(s.Folder)):
		return errors.New("backend.folder: a folder of the repository")
	case s.Run == "" || !filepath.IsLocal(filepath.FromSlash(s.Run)) || !strings.HasSuffix(s.Run, ".py"):
		return errors.New("backend.run: a Python script of that folder")
	case s.Requirements != "" && !filepath.IsLocal(filepath.FromSlash(s.Requirements)):
		return errors.New("backend.requirements: a file of that folder")
	case len(s.Paths) == 0:
		return errors.New("backend.paths: which addresses it answers")
	}
	for _, p := range s.Paths {
		if !strings.HasPrefix(p, "/") || strings.HasPrefix(p, "/__app") {
			return errors.New("backend.paths: they begin with /")
		}
	}
	return nil
}

// Answers says whether the backend is asked for this address.
func (s Spec) Answers(path string) bool {
	for _, p := range s.Paths {
		if path == strings.TrimSuffix(p, "/") || strings.HasPrefix(path, strings.TrimSuffix(p, "/")+"/") {
			return true
		}
	}
	return false
}

// Server is a running backend.
type Server struct {
	http.Handler
	stop context.CancelFunc
	done chan struct{}
}

// Stop ends it.
func (s *Server) Stop() { s.stop(); <-s.done }

func python() (string, []string, error) {
	names := [][]string{{"python3"}, {"python"}}
	if runtime.GOOS == "windows" {
		names = [][]string{{"py", "-3"}, {"python"}, {"python3"}}
	}
	for _, n := range names {
		if p, err := exec.LookPath(n[0]); err == nil && quiet.Hide(exec.Command(p, append(n[1:], "-c", "import sys, venv; assert sys.version_info >= (3, 9)")...)).Run() == nil {
			return p, n[1:], nil
		}
	}
	return "", nil, errors.New("this app needs Python 3.9 or later (python.org)")
}

// Start puts the files in the folder home, installs what they ask for and runs the script. The script learns from its
// environment where to listen (PORT, always at 127.0.0.1), where it may write (APP_DATA) and the word every request carries
// in the header X-App-Key (APP_KEY), so that no other program can talk to it.
func Start(home string, s Spec, files map[string][]byte, tell func(string)) (*Server, error) {
	if err := s.Check(); err != nil {
		return nil, err
	}
	if files[s.Run] == nil {
		return nil, fmt.Errorf("%s/%s is not in the repository", s.Folder, s.Run)
	}
	code, data, env := filepath.Join(home, "code"), filepath.Join(home, "data"), filepath.Join(home, "python")
	if err := os.RemoveAll(code); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(data, 0o700); err != nil {
		return nil, err
	}
	for n, b := range files {
		if !filepath.IsLocal(filepath.FromSlash(n)) {
			return nil, fmt.Errorf("%s: not a name inside the folder", n)
		}
		f := filepath.Join(code, filepath.FromSlash(n))
		if err := os.MkdirAll(filepath.Dir(f), 0o700); err != nil {
			return nil, err
		}
		if err := os.WriteFile(f, b, 0o600); err != nil {
			return nil, err
		}
	}
	program := filepath.Join(env, "bin", "python")
	if runtime.GOOS == "windows" {
		program = filepath.Join(env, "Scripts", "python.exe")
	}
	if quiet.Hide(exec.Command(program, "-c", "")).Run() != nil {
		tell("python")
		p, args, err := python()
		if err != nil {
			return nil, err
		}
		if out, err := quiet.Hide(exec.Command(p, append(args, "-m", "venv", "--clear", env)...)).CombinedOutput(); err != nil {
			return nil, fmt.Errorf("python environment: %w: %s", err, tail(out))
		}
	}
	if s.Requirements != "" {
		h := sha256.Sum256(files[s.Requirements])
		sum, mark := hex.EncodeToString(h[:]), filepath.Join(env, "installed")
		if had, _ := os.ReadFile(mark); string(had) != sum {
			tell("requirements")
			c := quiet.Hide(exec.Command(program, "-m", "pip", "install", "--disable-pip-version-check", "-q", "-r", filepath.FromSlash(s.Requirements)))
			c.Dir = code
			if out, err := c.CombinedOutput(); err != nil {
				return nil, fmt.Errorf("requirements: %w: %s", err, tail(out))
			}
			os.WriteFile(mark, []byte(sum), 0o600)
		}
	}
	tell("start")
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, err
	}
	at, key := l.Addr().String(), rand.Text()
	l.Close()
	_, port, _ := net.SplitHostPort(at)
	ctx, stop := context.WithCancel(context.Background())
	c := quiet.Hide(exec.CommandContext(ctx, program, filepath.FromSlash(s.Run)))
	c.Dir = code
	c.Env = append(os.Environ(), "PORT="+port, "HOST=127.0.0.1", "APP_DATA="+data, "APP_KEY="+key, "PYTHONUNBUFFERED=1")
	log, err := os.Create(filepath.Join(home, "backend.log"))
	if err != nil {
		stop()
		return nil, err
	}
	c.Stdout, c.Stderr = log, log
	if err := c.Start(); err != nil {
		stop()
		return nil, err
	}
	done := make(chan struct{})
	go func() { c.Wait(); log.Close(); close(done) }()
	for i := 0; ; i++ {
		if n, err := net.DialTimeout("tcp", at, time.Second); err == nil {
			n.Close()
			break
		}
		select {
		case <-done:
			stop()
			b, _ := os.ReadFile(log.Name())
			return nil, errors.New("the program of this app stopped: " + tail(b))
		case <-time.After(200 * time.Millisecond):
		}
		if i > 150 {
			stop()
			<-done
			return nil, errors.New("the program of this app does not answer")
		}
	}
	to := &url.URL{Scheme: "http", Host: at}
	proxy := &httputil.ReverseProxy{Rewrite: func(r *httputil.ProxyRequest) {
		r.SetURL(to)
		r.Out.Header.Del("Cookie") // the key of the window is nobody else's business
		r.Out.Header.Set("X-App-Key", key)
	}, ErrorHandler: func(w http.ResponseWriter, _ *http.Request, err error) {
		w.WriteHeader(http.StatusBadGateway)
		io.WriteString(w, "the program of this app does not answer")
	}}
	return &Server{Handler: proxy, stop: stop, done: done}, nil
}

func tail(b []byte) string {
	if len(b) > 600 {
		b = b[len(b)-600:]
	}
	return strings.TrimSpace(string(b))
}
