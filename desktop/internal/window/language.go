package window

import (
	"os"
	"os/exec"
	"runtime"
	"strings"

	"github-file-renderer/internal/quiet"
)

// Language is that of the system, in two letters: "es".
func Language() string {
	for _, n := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		if v := os.Getenv(n); len(v) >= 2 && v != "C" && v != "POSIX" && !strings.HasPrefix(v, "C.") {
			return strings.ToLower(v[:2])
		}
	}
	var out []byte
	switch runtime.GOOS {
	case "windows":
		out, _ = quiet.Hide(exec.Command("reg", "query", `HKCU\Control Panel\International`, "/v", "LocaleName")).Output()
	case "darwin":
		out, _ = exec.Command("defaults", "read", "-g", "AppleLocale").Output()
	}
	if f := strings.Fields(string(out)); len(f) > 0 && len(f[len(f)-1]) >= 2 {
		return strings.ToLower(f[len(f)-1][:2])
	}
	return "en"
}
