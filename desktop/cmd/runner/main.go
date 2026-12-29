// Command runner is the program every app is made of. A generated app carries its content or its repository behind its own code
// (internal/config); without that it asks once which repository to open and is that app from then on.
package main

import (
	"errors"
	"flag"
	"fmt"
	"github-file-renderer/internal/self"
	"html"
	"log"
	"os"
	"path/filepath"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/server"
	"github-file-renderer/internal/window"
	"github-file-renderer/web"
)

func main() {
	quiet := flag.Bool("no-window", false, "only write the address, for a browser of your choice")
	profile := flag.String("profile", "apps", "a name of small letters: every profile has apps of its own")
	flag.Parse()
	app, files, err := config.Load()
	s := &server.Server{Files: files, Web: web.Files, Now: time.Now, Lang: window.Language()}
	switch {
	case errors.Is(err, os.ErrNotExist): // nothing inside and nothing beside: the collection of the person
		app = config.App{ID: *profile, Title: "Apps", Browse: true}
		s.Hub, err = &server.Hub{Window: s}, nil
		if !config.Name(app.ID) {
			err = errors.New("profile: use small letters, digits and hyphens")
		}
	case err == nil && app.Open != "": // a copy of the program for one app
		s.Hub = &server.Hub{Window: s, Single: app.Open}
	case err == nil && !app.Bundled && app.Token == "" && app.Ask: // its repository is known, the key is not
		s.Hub = &server.Hub{Window: s, Preset: connect.To{Repo: app.Repo, Ref: app.Ref, Path: app.Entry}}
	}
	if err != nil {
		tell("Error", err.Error())
		os.Exit(1)
	}
	s.App, s.Resume = app, os.Getenv(self.Resume)
	go self.Clean()
	if s.Expired() {
		os.RemoveAll(filepath.Join(server.Folder(app.ID), "files"))
		tell(app.Title, "This app has expired. / Esta aplicación ha caducado. / Diese App ist abgelaufen.")
		os.Exit(2)
	}
	at, err := s.Start()
	if err != nil && !errors.Is(err, server.ErrRunning) {
		tell("Error", err.Error())
		os.Exit(1)
	}
	if s.Hub != nil && err == nil {
		defer s.Hub.Close()
		at = s.Hub.First(at)
		if flag.NArg() == 1 && s.Hub.Single == "" { // a page or a folder dropped on the program, or "Open with"
			if to, bad := connect.Local(flag.Arg(0)); bad != nil {
				log.Println(bad)
			} else if own, bad := s.Hub.Open(to); bad != nil {
				log.Println(bad)
			} else {
				at = own
			}
		}
	}
	if *quiet {
		fmt.Println(at)
		if err == nil {
			select {}
		}
		return
	}
	where, prefer := filepath.Join(server.Folder(app.ID), "window"), ""
	if s.Hub != nil {
		prefer = s.Hub.Settings().Browser
	}
	if s.Resume != "" && err == nil && window.Running(where) { // after an update the window is there already
		for window.Running(where) {
			time.Sleep(2 * time.Second)
		}
		return
	}
	own, failed := window.Open(at, where, prefer)
	if failed != nil {
		log.Println(failed)
	}
	if own || err != nil {
		return
	}
	for s.Idle() < 2*time.Hour { // a tab of the usual browser does not say when it closes
		time.Sleep(time.Minute)
	}
}

// tell shows a message as a page: the program has no window of its own.
func tell(title, text string) {
	fmt.Fprintln(os.Stderr, title+": "+text)
	f, err := os.CreateTemp("", "app-*.html")
	if err != nil {
		return
	}
	fmt.Fprintf(f, `<!doctype html><meta charset="utf-8"><title>%s</title><body style="font:20px system-ui;margin:15vh auto;max-width:36em;padding:0 1em"><h1>%[1]s</h1><p>%s</p>`, html.EscapeString(title), html.EscapeString(text))
	f.Close()
	window.Show(f.Name())
}
