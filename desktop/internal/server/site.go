package server

import (
	"context"
	"encoding/base64"
	"io"
	"net/http"
	"net/url"
	"path"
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
