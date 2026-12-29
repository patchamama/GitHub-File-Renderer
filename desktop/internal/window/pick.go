package window

import (
	"context"
	"errors"
	"os/exec"
	"runtime"
	"strings"

	"github-file-renderer/internal/quiet"
)

// Pick shows the window of the system to choose a page, or a folder; "" when the person changed their mind.
func Pick(ctx context.Context, folder bool) (string, error) {
	var tries [][]string
	switch runtime.GOOS {
	case "windows":
		s := `[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -AssemblyName System.Windows.Forms;$o=New-Object System.Windows.Forms.Form -Property @{TopMost=$true};`
		if folder {
			s += `$d=New-Object System.Windows.Forms.FolderBrowserDialog;if($d.ShowDialog($o) -eq 'OK'){$d.SelectedPath}`
		} else {
			s += `$d=New-Object System.Windows.Forms.OpenFileDialog;$d.Filter='HTML, Markdown|*.html;*.htm;*.md;*.markdown';if($d.ShowDialog($o) -eq 'OK'){$d.FileName}`
		}
		tries = [][]string{{"powershell", "-NoProfile", "-STA", "-Command", s}}
	case "darwin":
		s := `POSIX path of (choose file of type {"public.html", "net.daringfireball.markdown", "md", "markdown"})`
		if folder {
			s = `POSIX path of (choose folder)`
		}
		tries = [][]string{{"osascript", "-e", s}}
	default:
		if folder {
			tries = [][]string{{"zenity", "--file-selection", "--directory"}, {"kdialog", "--getexistingdirectory"}}
		} else {
			tries = [][]string{{"zenity", "--file-selection", "--file-filter=*.html *.htm *.md *.markdown"}, {"kdialog", "--getopenfilename", ".", "*.html *.htm *.md *.markdown"}}
		}
	}
	for _, t := range tries {
		if _, err := exec.LookPath(t[0]); err != nil {
			continue
		}
		out, err := quiet.Hide(exec.CommandContext(ctx, t[0], t[1:]...)).Output()
		var said *exec.ExitError
		if err != nil && !errors.As(err, &said) {
			return "", err
		}
		return strings.TrimSpace(string(out)), nil
	}
	return "", errors.New("install zenity to choose files")
}
