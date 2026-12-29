package server

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github-file-renderer/internal/connect"
)

func TestAnAccountShowsItsRepositoriesAndItsKeyStaysHere(t *testing.T) {
	commit := "1"
	hub(t, map[string]string{"index.html": "<h1>one</h1>", "user": `{"login":"me"}`, "repos": `[{"full_name":"me/play","private":true,"default_branch":"main"}]`, "found": `{"items":[{"full_name":"you/play"}]}`,
		"tree": `{"tree":[{"path":"index.html","type":"blob"},{"path":"docs","type":"tree"},{"path":"docs/read.md","type":"blob"},{"path":"a.js","type":"blob"}]}`}, &commit)
	s, c, at := start(t, connect.To{})
	ask(t, c, at)
	base := "http://" + s.host + "/__app/connect/"
	if code, _ := post(t, c, base+"accounts", `{"token":"bad"}`); code == 200 {
		t.Error("a bad key became an account")
	}
	if code, text := post(t, c, base+"accounts", `{"token":"good"}`); code != 200 || !strings.Contains(text, `"login":"me"`) || strings.Contains(text, "good") {
		t.Fatal(code, text)
	}
	if _, text, _ := ask(t, c, base+"repos?account=me"); !strings.Contains(text, "me/play") {
		t.Error("repos", text)
	}
	if _, text, _ := ask(t, c, base+"repos?account=me&all=1&q=play"); !strings.Contains(text, "you/play") {
		t.Error("search", text)
	}
	if _, text, _ := ask(t, c, base+"tree?account=me&repo=me/play"); !strings.Contains(text, `"files":["index.html","docs/read.md"]`) || !strings.Contains(text, `"private":true`) {
		t.Error("tree", text)
	}
	id, own := enter(t, c, "http://"+s.host, `{"address":"me/play","account":"me"}`)
	if _, text, _ := ask(t, c, own+"/"); !strings.HasPrefix(text, "<h1>one</h1>") || !strings.Contains(text, "keys.js") {
		t.Error("page", text)
	}
	if code, _, _ := ask(t, c, base+"code?app="+id); code != 409 {
		t.Error("the key of the account can be given away:", code)
	}
	if code, _ := post(t, c, base+"copy?app="+id, `{}`); code != 409 {
		t.Error("a copy with the key of the account:", code)
	}
	b, _ := os.ReadFile(filepath.Join(connect.Folder(s.App.ID+"-"+id), "connection.json"))
	if strings.Contains(string(b), "good") {
		t.Error("the key of the account is kept with the app")
	}
	if code, text := post(t, c, base+"accounts", `{"forget":"me"}`); code != 200 || strings.Contains(text, `"login"`) {
		t.Error("forget", code, text)
	}
	if code, _ := post(t, c, base+"browse", `{"url":"https://example.com/"}`); code != 403 {
		t.Error("opens any page:", code)
	}
	if code, text := post(t, c, base+"prefs", `{"prefs":{"skin":"win95","lang":"it"}}`); code != 200 || !strings.Contains(text, "win95") || s.Hub.Settings().Lang != "it" {
		t.Error("prefs", code, text)
	}
}
