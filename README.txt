MUSIC STAND: running your own copy

The iPad needs to load this folder once over HTTPS. After that it runs offline.

GitHub Pages (easiest)
1. Make a new repository and upload every file in this folder.
2. Settings > Pages > Deploy from branch > main > / (root).
3. Open the address it gives you in Safari on the iPad.
4. Share > Add to Home Screen. Open it once from the Home Screen while online.

Your own Ubuntu server
1. Point a domain name at the server and open ports 80 and 443.
2. Install Caddy, copy this folder to /srv/music, and use this Caddyfile:
     your.domain.example {
       root * /srv/music
       file_server
     }
3. Then follow steps 3 and 4 above.

Songs are stored in the browser on that iPad. Use Add > Back up library now and then.
If you edit the app's files, change the version name at the top of sw.js so the iPad picks up the change.

Includes alphaTab (MPL-2.0), pdf.js (Apache-2.0), the Bravura font (SIL OFL 1.1) and the Sonivox sound bank (Apache-2.0). License texts are in LICENSES.txt.
