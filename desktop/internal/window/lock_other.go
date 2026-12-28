//go:build !windows

package window

import (
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
)

// While it runs, the browser leaves a link that names its process: "computer-1234", or "127.0.0.1:+1234" (Firefox).
func locked(profile string) bool {
	for _, n := range []string{"SingletonLock", "lock"} {
		to, err := os.Readlink(filepath.Join(profile, n))
		if err != nil {
			continue
		}
		pid, err := strconv.Atoi(to[strings.LastIndexAny(to, "-+")+1:])
		if err == nil && pid > 0 && syscall.Kill(pid, 0) != syscall.ESRCH {
			return true
		}
	}
	// Firefox on macOS leaves no link, but takes a lock on a file
	f, err := os.OpenFile(filepath.Join(profile, ".parentlock"), os.O_RDWR, 0)
	if err != nil {
		return false
	}
	defer f.Close()
	l := syscall.Flock_t{Type: syscall.F_WRLCK}
	return syscall.FcntlFlock(f.Fd(), syscall.F_GETLK, &l) == nil && l.Type != syscall.F_UNLCK
}
