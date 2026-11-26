BUMIRA WEBSITE + WASTE SORTING ADVENTURE
========================================

Isi folder:
- index.html: website utama BUMIRA
- styles.css / script.js: tampilan dan interaksi website utama
- assets/: logo dan ilustrasi BUMIRA, termasuk ilustrasi sungai untuk CTA game
- waste-sorting-adventure/: website game yang terpisah

MENJALANKAN DI KOMPUTER (Windows)
1. Ekstrak folder ZIP.
2. Buka folder bumira-website di VS Code.
3. Buka terminal pada folder tersebut.
4. Jalankan:
   npx --yes http-server . -p 5500 -a 0.0.0.0
5. Buka website utama:
   http://localhost:5500
6. Klik CTA "Mainkan Waste Sorting Adventure" untuk membuka game.
   Atau buka langsung:
   http://localhost:5500/waste-sorting-adventure/

BERBAGI MELALUI WI-FI YANG SAMA
Gunakan IP lokal laptop sebagai pengganti localhost, misalnya:
http://192.168.111.49:5500
Game:
http://192.168.111.49:5500/waste-sorting-adventure/
Pastikan perangkat berada pada jaringan yang sama dan firewall mengizinkan akses.

CATATAN GAME
- Game single-player dengan satu sesi 60 detik.
- PC: WASD atau tombol panah untuk bergerak; spasi/Enter atau tombol AMBIL untuk mengambil sampah.
- Smartphone: gunakan tombol arah di bawah area permainan dan tombol AMBIL.
- Setelah mengambil sampah, pilih kategori Organik, Plastik, Kertas, Kaca, atau Logam.
- Pemilahan benar +100 poin; salah -25 poin.
- Backsound suasana air/alam dan efek suara dibuat secara generatif menggunakan Web Audio API.
- Browser biasanya mengharuskan suara dimulai setelah interaksi pengguna; tekan Mulai Petualangan untuk mengaktifkan audio.

IMPORTANT: Run the website through an HTTP local server (not by opening index.html with file://), because YouTube embedded videos may show Error 153 without a valid web referrer. From the website folder run: npx --yes http-server . -p 5500 -a 0.0.0.0 then open http://localhost:5500.
