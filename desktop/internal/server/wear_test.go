package server

import (
	"strings"
	"testing"
)

func TestThePadIsTheFirstScriptOfAnyPage(t *testing.T) {
	for page, before := range map[string]string{
		"<!doctype html><html><head lang=en><script>a</script></head>": "<!doctype html><html><head lang=en>",
		"<!DOCTYPE html>\n<html class=x><body>":                        "<!DOCTYPE html>\n<html class=x>",
		"<!doctype html><title>t</title>":                              "<!doctype html>",
		"<header>no head</header>":                                     "",
	} {
		got := string(wear([]byte(page)))
		if !strings.HasPrefix(got, before+`<script src="/__app/web/pad.js">`) || !strings.HasSuffix(got, `keys.js"></script>`) {
			t.Error(got)
		}
	}
}
