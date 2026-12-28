package config

import (
	"bytes"
	"io"
	"testing"
	"time"
)

var app = App{ID: "demo", Title: "Demo", Repo: "someone/secret-repo", Ref: "main", Entry: "docs/index.html", Token: "github_pat_x", Expires: "2027-12-24"}

func TestPayloadSurvivesBehindAProgramAndHidesItsNames(t *testing.T) {
	p, err := Pack(app, map[string][]byte{"docs/index.html": []byte("<h1>hi</h1>")})
	if err != nil {
		t.Fatal(err)
	}
	for _, secret := range []string{"secret-repo", "github_pat_x", "index.html"} {
		if bytes.Contains(p, []byte(secret)) {
			t.Errorf("%q can be read in the program", secret)
		}
	}
	got, files, err := Unpack(append([]byte("program"), p...))
	if err != nil || got != app {
		t.Fatalf("got %+v, %v", got, err)
	}
	f, err := files.Open("files/docs/index.html")
	if err != nil {
		t.Fatal(err)
	}
	if b, _ := io.ReadAll(f); string(b) != "<h1>hi</h1>" {
		t.Errorf("file came back as %q", b)
	}
	p[40] ^= 1
	if _, _, err := Unpack(p); err == nil {
		t.Error("a damaged payload was accepted")
	}
}

func TestLastDayStillWorks(t *testing.T) {
	for day, want := range map[string]bool{"2027-12-24T23:59:00Z": false, "2027-12-25T00:00:00Z": true, "2020-01-01T00:00:00Z": false} {
		now, _ := time.Parse(time.RFC3339, day)
		if app.Expired(now) != want {
			t.Errorf("%s: expired = %v", day, !want)
		}
	}
	if (App{}).Expired(time.Now()) {
		t.Error("an app without a date expired")
	}
}

func TestCheckRefusesWhatCannotWork(t *testing.T) {
	for _, a := range []App{{Title: "x", Repo: "a/b", Entry: "x"}, {ID: "a", Title: "x", Repo: "a/b/../c", Entry: "x"}, {ID: "a", Title: "x", Repo: "a/b"}, {ID: "a", Title: "x", Repo: "a/b", Entry: "x", Expires: "soon"}} {
		if a.Check() == nil {
			t.Errorf("accepted %+v", a)
		}
	}
}
