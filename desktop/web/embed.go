// Package web carries the viewer inside the programs.
package web

import "embed"

//go:embed *.html *.css *.js vendor
var Files embed.FS
