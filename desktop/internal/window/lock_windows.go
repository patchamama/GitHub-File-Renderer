package window

import (
	"os"
	"path/filepath"
)

// While it runs, the browser holds a file open that nobody else can.
func locked(profile string) bool {
	for _, n := range []string{"lockfile", "parent.lock"} {
		f, err := os.OpenFile(filepath.Join(profile, n), os.O_RDWR, 0)
		if err == nil {
			f.Close()
		} else if there(err) {
			return true
		}
	}
	return false
}
