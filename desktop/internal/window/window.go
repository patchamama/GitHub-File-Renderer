// Package window opens an address of this computer as if it were a program: a window without tabs of Chromium, Chrome, Brave,
// Firefox or another browser that is installed, else the usual one.
package window

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

// Browser is one that is installed here.
type Browser struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	path string
}

// known are the browsers, the preferred ones first. Paths: Windows under the folders of programs, macOS the program, others the command.
var known = []struct {
	id, name     string
	windows, mac string
	linux        []string
}{
	{"chromium", "Chromium", `Chromium\Application\chrome.exe`, "Chromium", []string{"chromium", "chromium-browser"}},
	{"chrome", "Google Chrome", `Google\Chrome\Application\chrome.exe`, "Google Chrome", []string{"google-chrome", "google-chrome-stable"}},
	{"brave", "Brave", `BraveSoftware\Brave-Browser\Application\brave.exe`, "Brave Browser", []string{"brave-browser", "brave"}},
	{"firefox", "Firefox", `Mozilla Firefox\firefox.exe`, "Firefox", []string{"firefox"}},
	{"vivaldi", "Vivaldi", `Vivaldi\Application\vivaldi.exe`, "Vivaldi", []string{"vivaldi", "vivaldi-stable"}},
	{"edge", "Microsoft Edge", `Microsoft\Edge\Application\msedge.exe`, "Microsoft Edge", []string{"microsoft-edge", "microsoft-edge-stable"}},
}

// List gives the browsers of this computer in the order they are tried.
func List() []Browser {
	out := []Browser{}
	for _, k := range known {
		var places []string
		switch runtime.GOOS {
		case "windows":
			for _, base := range []string{"ProgramFiles", "ProgramFiles(x86)", "LocalAppData"} {
				if d := os.Getenv(base); d != "" {
					places = append(places, filepath.Join(d, k.windows))
				}
			}
		case "darwin":
			home, _ := os.UserHomeDir()
			for _, base := range []string{"/Applications", filepath.Join(home, "Applications")} {
				bin := k.mac
				if k.id == "firefox" {
					bin = "firefox"
				}
				places = append(places, filepath.Join(base, k.mac+".app", "Contents/MacOS", bin))
			}
		default:
			for _, n := range k.linux {
				if p, err := exec.LookPath(n); err == nil {
					places = append(places, p)
				}
			}
		}
		for _, p := range places {
			if _, err := os.Stat(p); err == nil {
				out = append(out, Browser{k.id, k.name, p})
				break
			}
		}
	}
	return out
}

// System is the choice of the usual browser of the computer, with its tabs.
const System = "system"

// Open shows the address, in the browser asked for when it is there. With a window of its own it returns when that window
// closes, and own is true; the profile keeps what the page saves.
func Open(address, profile, prefer string) (own bool, err error) {
	if prefer == System {
		return false, Show(address)
	}
	list := List()
	for i, b := range list {
		if b.ID == prefer {
			list = append([]Browser{b}, append(append([]Browser{}, list[:i]...), list[i+1:]...)...)
			break
		}
	}
	for _, b := range list {
		dir := profile + "-" + b.ID // one browser does not understand what another keeps
		if b.ID == "edge" {
			dir = profile
		}
		if os.MkdirAll(dir, 0o700) != nil {
			return false, Show(address)
		}
		args := []string{"--app=" + address, "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--window-size=1200,860"}
		if b.ID == "firefox" {
			args = []string{"-profile", dir, "-no-remote", "-new-window", address}
		}
		if exec.Command(b.path, args...).Start() == nil {
			Wait(dir)
			return true, nil
		}
	}
	return false, Show(address)
}

// Wait returns when the browser has let go of the profile. The process that was started says nothing: when the browser is
// open already, or starts itself again, it ends at once and the window belongs to another.
func Wait(profile string) {
	for range 40 { // it takes a moment to begin
		if locked(profile) {
			break
		}
		time.Sleep(500 * time.Millisecond)
	}
	for quiet := 0; quiet < 3; time.Sleep(time.Second) {
		if quiet++; locked(profile) {
			quiet = 0
		}
	}
}

// Running says whether a window of this profile is open, in any browser.
func Running(profile string) bool {
	some, _ := filepath.Glob(profile + "-*")
	for _, d := range append(some, profile) {
		if locked(d) {
			return true
		}
	}
	return false
}

// Show opens the usual browser.
func Show(address string) error {
	switch runtime.GOOS {
	case "windows":
		return exec.Command("rundll32", "url.dll,FileProtocolHandler", address).Start()
	case "darwin":
		return exec.Command("open", address).Start()
	}
	return exec.Command("xdg-open", address).Start()
}

func there(err error) bool { return !errors.Is(err, os.ErrNotExist) }
