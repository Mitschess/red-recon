// Pemasang dan penghapus Red Recon. Satu sumber untuk dua program: tanpa HAPUS = "Red Recon Setup.exe", dengan HAPUS = penghapusnya.
// Dipasang untuk pengguna ini saja (tanpa hak admin). Ditulis untuk C# 5 supaya bisa dirakit dengan csc.exe bawaan Windows (lihat buat-installer.mjs).
// Tanpa jendela: /senyap, ditambah /tanpadesktop (pasang), /semua (hapus termasuk setelan), /folder="..." (pasang di tempat lain).
using System; using System.Diagnostics; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Text; using System.IO; using System.Linq; using System.Reflection;
using System.Security.Cryptography; using System.Text; using System.Threading; using System.Windows.Forms; using Microsoft.Win32;
#if HAPUS
[assembly: AssemblyTitle("Uninstall Red Recon")]
#else
[assembly: AssemblyTitle("Red Recon Setup")]
#endif
[assembly: AssemblyProduct("Red Recon")] [assembly: AssemblyCompany("MITSCHESS")] [assembly: AssemblyVersion("2.0.0.0")]

class Terbuka : Exception { public Terbuka() : base("Red Recon is still open. Close the game, then try again.") { } }

static class Kerja {
  public const string Nama = "Red Recon", KunciReg = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\RedRecon";
  static readonly Assembly A = Assembly.GetExecutingAssembly(); public static string Folder, Game, Penghapus; public static bool Sudah;
  public static Stream Isi(string n) { return A.GetManifestResourceStream(n); }
  public static void Tempat(string f) {
#if HAPUS
    Folder = Path.GetFullPath(f ?? Application.StartupPath);
#else
    if (f == null) try { using (var k = Registry.CurrentUser.OpenSubKey(KunciReg)) { var l = k == null ? null : k.GetValue("InstallLocation") as string; if (!string.IsNullOrEmpty(l) && File.Exists(Path.Combine(l, Nama + ".exe"))) f = l; } } catch { }
    Folder = Path.GetFullPath(f ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", Nama));
#endif
    Game = Path.Combine(Folder, Nama + ".exe"); Penghapus = Path.Combine(Folder, "Uninstall " + Nama + ".exe"); Sudah = File.Exists(Game);
  }
  static string Lnk(Environment.SpecialFolder f) { return Path.Combine(Environment.GetFolderPath(f), Nama + ".lnk"); }
  static string Desktop { get { return Lnk(Environment.SpecialFolder.DesktopDirectory); } }
  static string Mulai { get { return Lnk(Environment.SpecialFolder.Programs); } }
  static string Tujuan(string lnk) { if (!File.Exists(lnk)) return null; try { dynamic s = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")); return (string)s.CreateShortcut(lnk).TargetPath; } catch { return null; } }
  static bool Milikku(string lnk) { return string.Equals(Tujuan(lnk), Game, StringComparison.OrdinalIgnoreCase); }
  public static bool AdaDesktop { get { return Milikku(Desktop); } }
  static void Pintasan(string lnk) { Directory.CreateDirectory(Path.GetDirectoryName(lnk)); dynamic s = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")), l = s.CreateShortcut(lnk); l.TargetPath = Game; l.WorkingDirectory = Folder; l.Description = "Modern war strategy, play together over LAN and room codes"; l.Save(); }
  static bool Terkunci(string f) { if (!File.Exists(f)) return false; try { using (File.Open(f, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) return false; } catch (IOException) { return true; } }
  static void Tulis(string sumber, string tujuan, Action<int> maju) { using (var d = Isi(sumber)) using (var k = File.Create(tujuan)) { var b = new byte[1 << 20]; long n = 0; int m; while ((m = d.Read(b, 0, b.Length)) > 0) { k.Write(b, 0, m); n += m; maju((int)(n * 100 / d.Length)); } } }

#if !HAPUS
  public static void Pasang(bool desktop, Action<int> maju) {
    if (!Environment.Is64BitOperatingSystem) throw new Exception("Red Recon needs 64-bit Windows 10 or 11.");
    if (Terkunci(Game)) throw new Terbuka(); long perlu; using (var g = Isi("game")) perlu = g.Length + (20L << 20);
    try { var d = new DriveInfo(Path.GetPathRoot(Folder)); if (d.IsReady && d.AvailableFreeSpace < perlu) throw new IOException("Space on drive " + d.Name + " is too low. Free up about " + (perlu >> 20) + " MB first."); } catch (ArgumentException) { }
    Directory.CreateDirectory(Folder); string baru = Game + ".baru";
    try { Tulis("game", baru, n => maju(n * 85 / 100)); if (File.Exists(Game)) File.Delete(Game); File.Move(baru, Game); } catch { try { File.Delete(baru); } catch { } throw; }   // versi lama baru diganti setelah yang baru utuh
    Tulis("penghapus", Penghapus, n => { }); try { File.Delete(Path.Combine(Folder, "Hapus " + Nama + ".exe")); } catch { } maju(90);   // nama penghapus di versi sebelum 1.2
    Pintasan(Mulai); if (desktop) Pintasan(Desktop); else if (AdaDesktop) File.Delete(Desktop); maju(95);
    string versi; using (var r = new StreamReader(Isi("versi"))) versi = r.ReadToEnd().Trim();
    using (var k = Registry.CurrentUser.CreateSubKey(KunciReg)) {
      k.SetValue("DisplayName", Nama); k.SetValue("DisplayVersion", versi); k.SetValue("Publisher", "MITSCHESS"); k.SetValue("DisplayIcon", Game + ",0"); k.SetValue("InstallLocation", Folder); k.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"));
      k.SetValue("UninstallString", "\"" + Penghapus + "\""); k.SetValue("QuietUninstallString", "\"" + Penghapus + "\" /senyap"); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1); k.SetValue("EstimatedSize", (int)((new FileInfo(Game).Length + new FileInfo(Penghapus).Length) / 1024));
    } maju(100);
  }
#else
  // Folder isi game yang dibongkar peluncur; harus sama dengan Data dan penanda "sedang terbuka" di Peluncur.cs.
  static string Data() { var d = Environment.GetEnvironmentVariable("RECON_DATA"); return Path.GetFullPath(string.IsNullOrEmpty(d) ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RedRecon") : d); }
  static bool Jalan(string data) { string s; using (var h = SHA256.Create()) s = BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(data.ToLowerInvariant())), 0, 6).Replace("-", ""); Mutex m; if (!Mutex.TryOpenExisting("RedRecon-" + s, out m)) return false; m.Dispose(); return true; }
  public static void Hapus(bool semua, Action<int> maju) {
    string data = Data(); if (Terkunci(Game) || Jalan(data)) throw new Terbuka(); maju(10);
    foreach (var l in new[] { Desktop, Mulai }) if (Milikku(l)) File.Delete(l); maju(20);
    if (Directory.Exists(data)) { if (semua) Directory.Delete(data, true); else foreach (var d in Directory.GetDirectories(data, "versi-*").Concat(Directory.GetDirectories(data, "mesin"))) Directory.Delete(d, true); } maju(80);
    if (File.Exists(Game)) File.Delete(Game);
    bool punyaku; using (var k = Registry.CurrentUser.OpenSubKey(KunciReg)) punyaku = k != null && string.Equals(k.GetValue("InstallLocation") as string, Folder, StringComparison.OrdinalIgnoreCase); if (punyaku) Registry.CurrentUser.DeleteSubKeyTree(KunciReg, false);
    // Program yang sedang berjalan tidak bisa dihapus, tetapi bisa dipindah. Sisanya dibersihkan Windows bersama folder sementara.
    Environment.CurrentDirectory = Path.GetTempPath(); string aku = Application.ExecutablePath;
    if (string.Equals(aku, Penghapus, StringComparison.OrdinalIgnoreCase)) { var t = Path.Combine(Path.GetTempPath(), "hapus-red-recon-" + DateTime.Now.Ticks + ".tmp"); if (string.Equals(Path.GetPathRoot(t), Path.GetPathRoot(aku), StringComparison.OrdinalIgnoreCase)) File.Move(aku, t); else NantiHapus(aku, Folder); }
    if (Directory.Exists(Folder) && !Directory.EnumerateFileSystemEntries(Folder).Any()) Directory.Delete(Folder); maju(100);      // berkas lain milik pengguna di folder ini tidak disentuh
  }
  // Beda drive: program yang berjalan tidak bisa dipindah ke sana, jadi dihapus sesaat setelah penghapus ini ditutup. rmdir hanya berhasil kalau foldernya kosong.
  static void NantiHapus(string aku, string folder) { Application.ApplicationExit += (o, e) => Nanti(aku, folder); AppDomain.CurrentDomain.ProcessExit += (o, e) => Nanti(aku, folder); }
  static bool dipesan; static void Nanti(string aku, string folder) { if (dipesan) return; dipesan = true; Process.Start(new ProcessStartInfo("cmd.exe", "/d /c ping 127.0.0.1 -n 3 >nul & del /q \"" + aku + "\" & rmdir \"" + folder + "\"") { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() }); }
#endif

  [STAThread] static int Main(string[] a) {
    var f = a.FirstOrDefault(x => x.StartsWith("/folder=", StringComparison.OrdinalIgnoreCase)); Tempat(f == null ? null : f.Substring(8).Trim('"'));
    if (a.Contains("/senyap")) {
#if HAPUS
      try { Hapus(a.Contains("/semua"), n => { }); return 0; }
#else
      try { Pasang(!a.Contains("/tanpadesktop"), n => { }); return 0; }
#endif
      catch (Terbuka e) { Console.Error.WriteLine(e.Message); return 2; } catch (Exception e) { Console.Error.WriteLine(e); return 1; }
    }
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new Papan()); return 0;
  }
}

class Papan : Form {
  public static readonly Color Dasar = Color.FromArgb(16, 20, 21), Terang = Color.FromArgb(232, 236, 228), Redup = Color.FromArgb(154, 166, 159), Merah = Color.FromArgb(229, 55, 42), Jingga = Color.FromArgb(255, 122, 100);
  const int L = 760, TG = 330, T = 540; readonly Image latar; readonly float s; readonly Label judul, teks, tempat; readonly Centang pilih; readonly Tombol utama, tutup, ubah; readonly System.Windows.Forms.Timer jam = new System.Windows.Forms.Timer { Interval = 15 };
  volatile int persen; float tampak; bool sibuk, beres; Exception galat;
#if HAPUS
  const bool HAPUS = true;
#else
  const bool HAPUS = false;
#endif
  public Papan() {
    using (var g = CreateGraphics()) s = g.DpiX / 96f;
    AutoScaleMode = AutoScaleMode.None; DoubleBuffered = true; FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; BackColor = Dasar; ClientSize = new Size(P(L), P(T)); Text = HAPUS ? "Uninstall " + Kerja.Nama : Kerja.Nama + " Setup"; Icon = new Icon(Kerja.Isi("ikon")); latar = Image.FromStream(Kerja.Isi("latar"));
    judul = new Label { Bounds = R(30, 352, 700, 32), Font = F(17, FontStyle.Bold), BackColor = Dasar, UseMnemonic = false }; teks = new Label { Bounds = R(31, 386, 698, 42), Font = F(10.5f, FontStyle.Regular), ForeColor = Redup, BackColor = Dasar, UseMnemonic = false };
    tempat = new Label { Bounds = R(31, 436, 590, 24), Font = F(10, FontStyle.Regular), ForeColor = Terang, BackColor = Dasar, UseMnemonic = false, AutoEllipsis = true, TextAlign = ContentAlignment.MiddleLeft }; ubah = new Tombol { Bounds = R(634, 432, 96, 32), Font = F(10, FontStyle.Regular), Text = "Change", BackColor = Dasar, Skala = s };
    pilih = new Centang { Bounds = R(28, 486, 370, 34), Font = F(10.5f, FontStyle.Regular), ForeColor = Terang, BackColor = Dasar, Skala = s }; utama = new Tombol { Bounds = R(560, 480, 170, 44), Font = F(12, FontStyle.Bold), BackColor = Dasar, Utama = true, Skala = s }; tutup = new Tombol { Bounds = R(438, 480, 112, 44), Font = F(11, FontStyle.Regular), BackColor = Dasar, Skala = s };
    ubah.TabIndex = 0; pilih.TabIndex = 1; tutup.TabIndex = 2; utama.TabIndex = 3; Controls.AddRange(new Control[] { judul, teks, tempat, ubah, pilih, utama, tutup }); AcceptButton = utama; CancelButton = tutup; ActiveControl = utama; foreach (Control c in new Control[] { pilih, utama, tutup, ubah }) c.Cursor = Cursors.Hand;
    utama.Click += (o, e) => { if (beres && !HAPUS) { try { Process.Start(new ProcessStartInfo(Kerja.Game) { WorkingDirectory = Kerja.Folder }); } catch (Exception x) { Salah(x); return; } Close(); } else if (beres) Close(); else Mulai(); };
    ubah.Click += (o, e) => { using (var d = new FolderBrowserDialog { Description = "Choose where to put the Red Recon folder." }) if (d.ShowDialog(this) == DialogResult.OK) { var f = d.SelectedPath; Kerja.Tempat(string.Equals(Path.GetFileName(f.TrimEnd('\\')), Kerja.Nama, StringComparison.OrdinalIgnoreCase) ? f : Path.Combine(f, Kerja.Nama)); Awal(); } };
    tutup.Click += (o, e) => { if (!sibuk) Close(); }; FormClosing += (o, e) => { if (sibuk && e.CloseReason == CloseReason.UserClosing) e.Cancel = true; };
    jam.Tick += (o, e) => { tampak += Math.Max(.6f, (persen - tampak) * .09f); if (tampak >= persen) tampak = persen; Invalidate(R(0, 430, L, 90)); if (tampak >= 100 || galat != null) { jam.Stop(); Selesai(); } };
    Awal();
  }
  int P(float n) { return (int)Math.Round(n * s); }
  Rectangle R(float x, float y, float w, float h) { return new Rectangle(P(x), P(y), P(w), P(h)); }
  static Font F(float n, FontStyle g) { return new Font("Bahnschrift", n, g); }
  void Awal() {
    bool sudah = Kerja.Sudah; tempat.Text = Kerja.Folder; ubah.Visible = !HAPUS && !sudah;
    if (HAPUS) { Tulis("Remove Red Recon?", "The game and its shortcuts will be removed. Your settings are kept unless you tick the option below.", "Remove", "Cancel"); pilih.Text = "Also remove settings, saves, and commander name"; pilih.Checked = false; }
    else { Tulis(sudah ? "Update Red Recon" : "Install Red Recon", sudah ? "The installed version will be replaced by this one. Your settings stay the same." : "Needs about 300 MB. No admin rights, Node.js, or internet required.", sudah ? "Update" : "Install", "Cancel"); pilih.Text = "Create a desktop shortcut"; pilih.Checked = !sudah || Kerja.AdaDesktop; }
  }
  void Tulis(string j, string t, string u, string b) { judul.Text = j; judul.ForeColor = Terang; teks.Text = t; utama.Text = u; tutup.Text = b; }
  void Mulai() {
    galat = null; persen = 0; tampak = 0; sibuk = true; bool c = pilih.Checked; tempat.Visible = ubah.Visible = pilih.Visible = utama.Visible = tutup.Visible = false; Tulis(HAPUS ? "Removing" : "Installing", Kerja.Folder, utama.Text, tutup.Text); jam.Start(); Invalidate();
    var t = new Thread(() => { try { Jalankan(c); } catch (Exception x) { galat = x; } }); t.SetApartmentState(ApartmentState.STA); t.IsBackground = true; t.Start();
  }
#if HAPUS
  void Jalankan(bool c) { Kerja.Hapus(c, n => persen = n); }
#else
  void Jalankan(bool c) { Kerja.Pasang(c, n => persen = n); }
#endif
  void Selesai() {
    sibuk = false; utama.Visible = tutup.Visible = true; if (galat != null) { Salah(galat); return; } beres = true;
    if (HAPUS) { Tulis("Red Recon was removed", pilih.Checked ? "Your settings were removed too." : "Your settings are still there and will be used if you install the game again.", "Close", ""); tutup.Visible = false; }
    else Tulis("Ready for battle", pilih.Checked ? "Open it any time from the desktop or Start Menu." : "Open it any time from the Start Menu.", "Play now", "Close");
    utama.Focus(); Invalidate();
  }
  void Salah(Exception x) { Tulis(HAPUS ? "Not removed" : "Not installed", x is UnauthorizedAccessException ? (HAPUS ? "Windows refused to delete the files. " : "Windows refused to write to that folder. Choose another one, or check whether an antivirus is blocking it. ") + x.Message : x.Message, "Try again", "Close"); judul.ForeColor = Jingga; tempat.Visible = pilih.Visible = true; ubah.Visible = !HAPUS && !Kerja.Sudah; tampak = 0; utama.Focus(); Invalidate(); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality; var a = new Rectangle(0, 0, P(L), P(TG)); if (e.ClipRectangle.Top < a.Bottom) { g.DrawImage(latar, a); if (HAPUS) using (var b = new SolidBrush(Color.FromArgb(120, Dasar))) g.FillRectangle(b, a); }
    using (var b = new SolidBrush(Merah)) g.FillRectangle(b, 0, P(TG), P(L), P(3)); if (!sibuk) return;
    using (var b = new SolidBrush(Color.FromArgb(44, 53, 54))) g.FillRectangle(b, R(31, 452, 698, 10)); using (var b = new SolidBrush(Merah)) g.FillRectangle(b, 31 * s, P(452), 698 * s * tampak / 100, P(10));
    TextRenderer.DrawText(g, (int)tampak + "%", F(11, FontStyle.Bold), R(31, 472, 698, 26), Terang, TextFormatFlags.Right | TextFormatFlags.Top);
  }
}

class Tombol : Button {
  public bool Utama; public float Skala = 1; bool atas, tekan;
  public Tombol() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true); FlatStyle = FlatStyle.Flat; }
  protected override void OnMouseEnter(EventArgs e) { atas = true; Invalidate(); base.OnMouseEnter(e); } protected override void OnMouseLeave(EventArgs e) { atas = tekan = false; Invalidate(); base.OnMouseLeave(e); }
  protected override void OnMouseDown(MouseEventArgs e) { tekan = true; Invalidate(); base.OnMouseDown(e); } protected override void OnMouseUp(MouseEventArgs e) { tekan = false; Invalidate(); base.OnMouseUp(e); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; float s = Skala; g.Clear(BackColor); var r = new RectangleF(0, 0, Width, Height); Color a = Utama ? (atas ? Color.FromArgb(255, 90, 69) : Color.FromArgb(240, 66, 50)) : (atas ? Color.FromArgb(66, 77, 78) : Color.FromArgb(50, 59, 60)), b = Utama ? Color.FromArgb(190, 38, 27) : Color.FromArgb(32, 38, 39); if (tekan) { var t = a; a = b; b = t; }
    using (var q = new LinearGradientBrush(r, a, b, 90f)) g.FillRectangle(q, r); using (var q = new Pen(Utama ? Color.FromArgb(255, 138, 120) : Color.FromArgb(86, 98, 98), Math.Max(1, (int)s))) g.DrawRectangle(q, 0, 0, Width - 1, Height - 1);
    if (Focused && ShowFocusCues) using (var q = new Pen(Color.White, Math.Max(1, (int)s))) g.DrawRectangle(q, 4 * s, 4 * s, Width - 1 - 8 * s, Height - 1 - 8 * s);
    TextRenderer.DrawText(g, Text, Font, Rectangle.Round(r), Color.White, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
  }
}

class Centang : CheckBox {
  public float Skala = 1; public Centang() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; float s = Skala, y = (Height - 20 * s) / 2; g.Clear(BackColor); g.SmoothingMode = SmoothingMode.AntiAlias; var r = new RectangleF(3 * s, y, 20 * s, 20 * s);
    using (var b = new SolidBrush(Checked ? Papan.Merah : Color.FromArgb(32, 38, 39))) g.FillRectangle(b, r); using (var q = new Pen(Checked ? Color.FromArgb(255, 138, 120) : Color.FromArgb(110, 122, 120), 1.2f * s)) g.DrawRectangle(q, r.X, r.Y, r.Width, r.Height);
    if (Checked) using (var q = new Pen(Color.White, 2.6f * s) { StartCap = LineCap.Round, EndCap = LineCap.Round, LineJoin = LineJoin.Round }) g.DrawLines(q, new[] { new PointF(8 * s, y + 10.5f * s), new PointF(11.7f * s, y + 14.3f * s), new PointF(18.3f * s, y + 6.3f * s) });
    TextRenderer.DrawText(g, Text, Font, new Rectangle((int)(32 * s), 0, Width - (int)(34 * s), Height), ForeColor, TextFormatFlags.VerticalCenter | TextFormatFlags.Left | TextFormatFlags.NoPrefix);
    if (Focused && ShowFocusCues) { int w = TextRenderer.MeasureText(Text, Font).Width; using (var q = new Pen(Color.White, 1.2f * s)) g.DrawRectangle(q, 1, 1, Math.Min(Width - 3 * s, 34 * s + w), Height - 3); }
  }
}
