//go:build !windows

package window

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

// A browser that is open already takes the window over: the program started ends at once, the window does not.
func TestTheWindowIsOverWhenTheBrowserLetsGo(t *testing.T) {
	dir := t.TempDir()
	c := exec.Command("sleep", "2")
	if err := c.Start(); err != nil {
		t.Skip(err)
	}
	go c.Wait()
	os.Symlink(fmt.Sprintf("host-%d", c.Process.Pid), filepath.Join(dir, "SingletonLock"))
	at := time.Now()
	Wait(dir)
	if d := time.Since(at); d < 2*time.Second || d > 9*time.Second {
		t.Error("waited", d)
	}
	if Running(dir) {
		t.Error("still running")
	}
}
