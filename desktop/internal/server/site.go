package server

import (
	"context"
	"encoding/base64"
	"io"
	"net/http"
	"net/url"
	"path"
	"path/filepath"
	"strings"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/github"
)

func load(ctx context.Context, at string, most int64) ([]byte, http.Header, error) {
	ctx, stop := context.WithTimeout(ctx, 15*time.Second)
	defer stop()
	r, err := http.NewRequestWithContext(ctx, "GET", at, nil)
	if err != nil {
		return nil, nil, err
	}
	r.Header.Set("User-Agent", "Mozilla/5.0 (github-file-renderer)")
	res, err := http.DefaultClient.Do(r)
	if err != nil {
		return nil, nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, nil, &github.Error{Code: res.StatusCode, Text: res.Status}
	}
	b, err := io.ReadAll(io.LimitReader(res.Body, most))
	return b, res.Header, err
}

// showSite opens a website that is already published. It is shown from its own address, inside this window when it allows that.
func (s *Server) showSite(ctx context.Context, t connect.To, title string) error {
	b, head, err := load(ctx, t.Site, 1<<20)
	if err != nil {
		return err
	}
	u, _ := url.Parse(t.Site)
	if title == "" {
		if title = heading(b); title == "" {
			title = u.Hostname()
		}
	}
	o := opened{to: t, frame: head.Get("X-Frame-Options") == "" && !strings.Contains(strings.ToLower(head.Get("Content-Security-Policy")), "frame-ancestors")}
	if l := linked.Find(b); l != nil {
		if _, rest, ok := strings.Cut(string(l), "href="); ok && len(rest) > 2 && strings.ContainsRune(`"'`, rune(rest[0])) {
			at, _, _ := strings.Cut(rest[1:], rest[:1])
			o.picture, o.kind = icon(ctx, u, at)
		}
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.App = config.App{ID: s.App.ID, Title: title, Lang: s.App.Lang, Expires: s.App.Expires}
	s.Client, s.Files, s.now = &github.Client{Clock: s.saw}, nil, o
	return nil
}

func icon(ctx context.Context, base *url.URL, at string) ([]byte, string) {
	if data, ok := strings.CutPrefix(at, "data:"); ok {
		kind, body, _ := strings.Cut(data, ",")
		plain, err := url.PathUnescape(body)
		if k, coded := strings.CutSuffix(kind, ";base64"); coded {
			b, bad := base64.StdEncoding.DecodeString(plain)
			kind, plain, err = k, string(b), bad
		}
		if err == nil && strings.HasPrefix(kind, "image/") {
			return []byte(plain), strings.Split(kind, ";")[0]
		}
		return nil, ""
	}
	u, err := base.Parse(at)
	if err != nil || u.Scheme != "https" {
		return nil, ""
	}
	b, _, err := load(ctx, u.String(), 1<<20)
	if err != nil || !strings.HasPrefix(Kind(path.Base(u.Path), b), "image/") {
		return nil, ""
	}
	return b, Kind(path.Base(u.Path), b)
}

// lend reads for a website a file, or the names of a folder, of the only folder it was lent. The page asks its frame and the
// frame asks here: the key of the account, which may open much more, stays in the program.
func (s *Server) lend(w http.ResponseWriter, r *http.Request, t connect.To) {
	p, at := strings.SplitN(t.Lends, "/", 3), r.URL.Query().Get("path")
	if at != "" && !filepath.IsLocal(filepath.FromSlash(at)) || strings.Contains(at, "\\") {
		reply(w, nil, &github.Error{Code: 400, Text: "outside of what was lent"})
		return
	}
	key, err := s.Hub.token(r.Context(), t.Account)
	if err != nil {
		reply(w, nil, err)
		return
	}
	c, repo, whole := &github.Client{Token: key}, p[0]+"/"+p[1], path.Join(p[2], at)
	if r.URL.Query().Has("list") {
		files, err := c.List(r.Context(), repo, whole)
		reply(w, map[string]any{"repo": repo, "files": files}, err)
		return
	}
	b, err := c.File(r.Context(), repo, "HEAD", whole)
	if err != nil {
		reply(w, nil, err)
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Write(b)
}
