// Package window opens an address of this computer as if it were a program: a window without tabs of Edge or Chrome when there
// is one, else the usual browser.
package window

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

func browsers() []string {
	switch runtime.GOOS {
	case "windows":
		var out []string
		for _, base := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LocalAppData")} {
			out = append(out, filepath.Join(base, `Microsoft\Edge\Application\msedge.exe`), filepath.Join(base, `Google\Chrome\Application\chrome.exe`))
		}
		return out
	case "darwin":
		return []string{"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/Applications/Chromium.app/Contents/MacOS/Chromium"}
	}
	var out []string
	for _, n := range []string{"google-chrome", "chromium", "chromium-browser", "microsoft-edge"} {
		if p, err := exec.LookPath(n); err == nil {
			out = append(out, p)
		}
	}
	return out
}

// Open shows the address. With its own window it returns when that window closes and own is true; the profile keeps what the
// page saves.
func Open(address, profile string) (own bool, err error) {
	for _, b := range browsers() {
		if _, err := os.Stat(b); err != nil {
			continue
		}
		c := exec.Command(b, "--app="+address, "--user-data-dir="+profile, "--no-first-run", "--no-default-browser-check", "--window-size=1200,860")
		if c.Start() == nil {
			return true, c.Wait()
		}
	}
	return false, Browser(address)
}

// Browser opens the usual browser.
func Browser(address string) error {
	switch runtime.GOOS {
	case "windows":
		return exec.Command("rundll32", "url.dll,FileProtocolHandler", address).Start()
	case "darwin":
		return exec.Command("open", address).Start()
	}
	return exec.Command("xdg-open", address).Start()
}
