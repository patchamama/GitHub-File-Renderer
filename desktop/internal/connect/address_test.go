package connect

import "testing"

func TestAnAddressWithoutItsBeginning(t *testing.T) {
	if a, err := Address("me.github.io/play/"); err != nil || a.Site != "https://me.github.io/play/" {
		t.Fatalf("site: %+v %v", a, err)
	}
	if a, err := Address("github.com/me/play"); err != nil || a.Repo != "me/play" {
		t.Fatalf("repository: %+v %v", a, err)
	}
	if a, err := Address("me/play.js"); err != nil || a.Repo != "me/play.js" || a.Site != "" {
		t.Fatalf("a dot in the name of the repository: %+v %v", a, err)
	}
}
