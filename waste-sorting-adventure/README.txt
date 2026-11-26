BUMIRA WASTE SORTING ADVENTURE — SEMI-3D VILLAGE EDITION (REVISI 4)

Menjalankan secara lokal:
1. Ekstrak paket website.
2. Buka folder bumira-website di VS Code.
3. Jalankan: npx --yes http-server . -p 5500 -a 0.0.0.0
4. Website utama: http://localhost:5500
5. Game: http://localhost:5500/waste-sorting-adventure/

Kontrol desktop: WASD/tombol panah untuk bergerak, SHIFT/tombol tangan untuk mengambil.
Kontrol mobile: joystick untuk bergerak, tombol tangan untuk mengambil.

Perbaikan Revisi 4:
- Sampah sisa makanan diubah menjadi sisa nasi dan sayuran yang lebih mudah dikenali.
- Kulit jeruk digambar sebagai kulit jeruk terkelupas, bukan buah bulat.
- Sampah dan karakter dibatasi pada koridor air bagian tengah, jauh dari batu, semak, dan tepian.
- Posisi spawn sampah dipindahkan dari tepian ke jalur air yang aman.
- Garis oval putih di sekitar sampah dan garis putus-putus penanda target dihapus.
- Efek rotasi acak per frame pada visual sisa makanan dihilangkan agar tidak glitch.

Catatan: Game menggunakan Canvas 2D dengan shading dan animasi bergaya semi-3D.
