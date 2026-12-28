// Package quiet starts programs without the black window Windows opens for them.
package quiet

import (
	"os/exec"
	"syscall"
)

// Hide returns c ready to run without a window.
func Hide(c *exec.Cmd) *exec.Cmd {
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return c
}
