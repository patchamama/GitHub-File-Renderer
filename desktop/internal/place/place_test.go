package place

import (
	"os"
	"path/filepath"
	"testing"
)

func TestACopyWithItsFolderIsPortable(t *testing.T) {
	old := program
	t.Cleanup(func() { program = old })
	dir, _ := filepath.EvalSymlinks(t.TempDir())
	for _, name := range []string{"apps", "Apps.app/Contents/MacOS/Apps"} {
		at := filepath.Join(dir, name)
		os.MkdirAll(filepath.Dir(at), 0o755)
		os.WriteFile(at, nil, 0o755)
		program = func() (string, error) { return at, nil }
		os.Remove(filepath.Join(dir, Name))
		if Portable() != "" {
			t.Error(name, "is portable without its folder")
		}
		os.Mkdir(filepath.Join(dir, Name), 0o755)
		if got := Portable(); got != filepath.Join(dir, Name) {
			t.Error(name, got)
		}
		if c, _ := Config(); c != filepath.Join(dir, Name, "config") {
			t.Error(c)
		}
	}
}
