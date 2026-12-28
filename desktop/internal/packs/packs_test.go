package packs

import (
	"bytes"
	"compress/gzip"
	"context"
	"errors"
	"testing"
)

func squeeze(s string) []byte {
	var b bytes.Buffer
	z := gzip.NewWriter(&b)
	z.Write([]byte(s))
	z.Close()
	return b.Bytes()
}

const index = `{"groups":[{"id":"base","title":{"en":"Base"},"for":["*"],"size":5,"open":6,"pieces":[0]},{"id":"es","title":{},"for":["es"],"size":5,"pieces":[1]},{"id":"big","title":{},"for":null,"size":5,"pieces":[1]}],
"pieces":[["aaaaaaaaaa",20,6],["bbbbbbbbbb",20,3]],"files":{"a/b":{"x.js":[0,0,2],"y.js":[0,2,4]},"":{"z":[1,0,3]}}}`

func TestAFileComesFromItsPackAlsoWithoutANetwork(t *testing.T) {
	x, err := Read(squeeze(index))
	if err != nil {
		t.Fatal(err)
	}
	asked, online := 0, true
	s := &Store{Index: x, Dir: t.TempDir(), At: "packs", Get: func(_ context.Context, p string) ([]byte, error) {
		if !online {
			return nil, errors.New("no network")
		}
		asked++
		return squeeze(map[string]string{"packs/aaaaaaaaaa.gz": "XXYYYY", "packs/bbbbbbbbbb.gz": "ZZZ"}[p]), nil
	}}
	if b, ok, err := s.Read(context.Background(), "a/b/y.js"); string(b) != "YYYY" || !ok || err != nil {
		t.Fatal(string(b), ok, err)
	}
	online = false
	if b, _, err := s.Read(context.Background(), "a/b/x.js"); string(b) != "XX" || err != nil {
		t.Error("the same pack was asked for again:", string(b), err)
	}
	if _, _, err := s.Read(context.Background(), "z"); err == nil {
		t.Error("read what is not here")
	}
	if _, ok, _ := s.Read(context.Background(), "other"); ok {
		t.Error("found what does not exist")
	}
	online = true
	s.Fetch(context.Background(), []string{"base", "es"})
	if asked != 2 || !s.Kept(0) || !s.Kept(1) {
		t.Error("asked", asked)
	}
	if e := s.States([]string{"es"}); !e[1].Want || e[1].Have != 1 || e[0].Want {
		t.Error(e)
	}
	s.Drop([]string{"base"})
	if s.Kept(1) || !s.Kept(0) {
		t.Error("dropped the wrong ones")
	}
}

func TestWhatIsKeptWithoutAsking(t *testing.T) {
	x, _ := Read([]byte(index))
	if g := x.Usual("es"); len(g) != 2 || g[1] != "es" {
		t.Error(g)
	}
	if g := x.Usual("fr"); len(g) != 1 {
		t.Error(g)
	}
	if _, err := Read([]byte(`{"pieces":[["../../x",1,1]]}`)); err == nil {
		t.Error("took a name that leaves the folder")
	}
}
