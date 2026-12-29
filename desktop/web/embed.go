// Package web carries the viewer inside the programs.
package web

import "embed"

//go:embed *.html *.css *.js *.svg vendor
var Files embed.FS
