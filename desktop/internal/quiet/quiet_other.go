//go:build !windows

// Package quiet starts programs without the black window Windows opens for them.
package quiet

import "os/exec"

// Hide returns c ready to run without a window.
func Hide(c *exec.Cmd) *exec.Cmd { return c }
