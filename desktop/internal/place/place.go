// Package place says where a program keeps what it saves: in a folder Apps-data beside it when there is one (a portable copy, on a
// USB stick for instance), else where the system wants it.
package place

import (
	"os"
	"path/filepath"
	"strings"
)

// Name of the folder that makes a copy portable.
const Name = "Apps-data"

var program = os.Executable

// Portable gives the folder beside the program, or nothing when there is none or it cannot be written.
func Portable() string {
	at, err := program()
	if err != nil {
		return ""
	}
	if real, err := filepath.EvalSymlinks(at); err == nil {
		at = real
	}
	dir := filepath.Dir(at)
	if i := strings.Index(filepath.ToSlash(dir)+"/", ".app/Contents/"); i >= 0 { // macOS: beside the .app, not inside
		dir = filepath.Dir(dir[:i] + ".app")
	}
	dir = filepath.Join(dir, Name)
	if s, err := os.Stat(dir); err != nil || !s.IsDir() {
		return ""
	}
	f, err := os.CreateTemp(dir, ".try")
	if err != nil {
		return ""
	}
	f.Close()
	os.Remove(f.Name())
	return dir
}

// Config is the folder for keys and lists.
func Config() (string, error) {
	if p := Portable(); p != "" {
		return filepath.Join(p, "config"), nil
	}
	return os.UserConfigDir()
}

// Cache is the folder for files, the window and the backend.
func Cache() (string, error) {
	if p := Portable(); p != "" {
		return filepath.Join(p, "files"), nil
	}
	return os.UserCacheDir()
}
