// Peluncur Red Recon: membongkar isi game sekali, menyalakan servernya diam-diam, lalu menampilkannya di jendela sendiri.
// Ditulis untuk C# 5 supaya bisa dirakit dengan csc.exe bawaan Windows (lihat buat-exe.mjs).
using System; using System.Diagnostics; using System.Drawing; using System.IO; using System.IO.Compression; using System.Linq; using System.Net; using System.Net.Sockets;
using System.Reflection; using System.Runtime.CompilerServices; using System.Runtime.InteropServices; using System.Security.Cryptography; using System.Text; using System.Threading; using System.Threading.Tasks; using System.Windows.Forms;
[assembly: AssemblyTitle("Red Recon")] [assembly: AssemblyProduct("Red Recon")] [assembly: AssemblyDescription("Modern war strategy with LAN and room codes")] [assembly: AssemblyVersion("1.3.0.0")]

static class Peluncur {
  public const string Judul = "Red Recon"; public static readonly Color Gelap = Color.FromArgb(20, 23, 26), Merah = Color.FromArgb(229, 55, 42);
  static readonly Assembly A = Assembly.GetExecutingAssembly(); public static string Data, Isi; static readonly StringBuilder log = new StringBuilder();

  [STAThread] static void Main() {
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    Data = Environment.GetEnvironmentVariable("RECON_DATA"); if (string.IsNullOrEmpty(Data)) Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RedRecon"); Data = Path.GetFullPath(Data);
    bool baru; using (var satu = new Mutex(true, "RedRecon-" + Sidik(Data.ToLowerInvariant()), out baru)) {
      if (!baru) { var w = Win.FindWindow(null, Judul); if (w != IntPtr.Zero) { if (Win.IsIconic(w)) Win.ShowWindow(w, 9); Win.SetForegroundWindow(w); } return; }
      string versi; using (var r = new StreamReader(A.GetManifestResourceStream("versi"))) versi = r.ReadToEnd().Trim();
      Isi = Path.Combine(Data, "versi-" + versi);
      AppDomain.CurrentDomain.AssemblyResolve += (s, e) => { var f = Path.Combine(Isi, "jendela", new AssemblyName(e.Name).Name + ".dll"); return File.Exists(f) ? Assembly.LoadFrom(f) : null; };
      Process node = null;
      try {
        var b = new byte[16]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(b); string kunci = BitConverter.ToString(b).Replace("-", "").ToLowerInvariant();
        int port = 34567; bool pertama = !File.Exists(Path.Combine(Isi, "siap.txt")) || !File.Exists(Node());
        using (var m = new Muat(pertama ? "Preparing the game. Only needed once." : "Opening the game.", maju => {
          if (pertama) Bongkar(n => maju(n * 7 / 10)); maju(75);
          for (; ; port++) { port = Port(port); node = Nyalakan(port, kunci); if (node != null) break; } maju(100);
        })) { m.ShowDialog(); if (m.Galat != null) throw m.Galat; if (node == null) return; }
        Tampilkan("http://127.0.0.1:" + port + "/", kunci);
      } catch (Exception e) { Catat(e.ToString()); MessageBox.Show("Red Recon could not be opened.\n\n" + e.Message + "\n\nFull log: " + Path.Combine(Data, "catatan.txt"), Judul, MessageBoxButtons.OK, MessageBoxIcon.Error); }
      finally { try { if (node != null && !node.HasExited) node.Kill(); } catch { } }
    }
  }
  public static Icon Ikon() { return new Icon(A.GetManifestResourceStream("ikon")); }      // semua ukuran, supaya tajam di taskbar
  static string Sidik(string s) { using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(s)), 0, 6).Replace("-", ""); }
  public static void Catat(string s) { lock (log) { try { Directory.CreateDirectory(Data); var f = Path.Combine(Data, "catatan.txt"); if (log.Length == 0) { if (File.Exists(f)) File.Copy(f, Path.Combine(Data, "catatan-lama.txt"), true); File.WriteAllText(f, ""); } log.Append('.'); File.AppendAllText(f, DateTime.Now.ToString("HH:mm:ss ") + s + "\r\n"); } catch { } } }

  static string Mesin() { return Path.Combine(Data, "mesin", "node.exe"); }
  static string Node() { var f = Path.Combine(Isi, "node.exe"); return File.Exists(f) ? f : Mesin(); }
  static void Bongkar(Action<int> maju) {
    Directory.CreateDirectory(Isi); string akar = Path.GetFullPath(Isi) + Path.DirectorySeparatorChar;
    using (var z = new ZipArchive(A.GetManifestResourceStream("paket"), ZipArchiveMode.Read)) {
      long total = z.Entries.Sum(e => e.Length), jadi = 0; var buf = new byte[1 << 17];
      foreach (var e in z.Entries) {
        var f = Path.GetFullPath(Path.Combine(akar, e.FullName)); if (!f.StartsWith(akar, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException(e.FullName);
        if (e.Name == "") { Directory.CreateDirectory(f); continue; } Directory.CreateDirectory(Path.GetDirectoryName(f));
        using (var d = e.Open()) using (var k = File.Create(f)) { int n; while ((n = d.Read(buf, 0, buf.Length)) > 0) { k.Write(buf, 0, n); jadi += n; maju((int)(jadi * 100 / Math.Max(1, total))); } }
        File.SetLastWriteTime(f, e.LastWriteTime.DateTime);
      }
    }
    // Windows Firewall mengingat izin per lokasi berkas, jadi node.exe ditaruh di tempat yang sama untuk semua versi: izinnya cukup diminta sekali.
    try { Directory.CreateDirectory(Path.GetDirectoryName(Mesin())); if (File.Exists(Mesin())) File.Delete(Mesin()); File.Move(Path.Combine(Isi, "node.exe"), Mesin()); } catch (Exception e) { Catat("node.exe tetap di folder versi: " + e.Message); }
    File.WriteAllText(Path.Combine(Isi, "siap.txt"), "ok");
    foreach (var d in Directory.GetDirectories(Data, "versi-*")) if (!string.Equals(d, Isi, StringComparison.OrdinalIgnoreCase)) try { Directory.Delete(d, true); } catch { }   // versi lama aplikasi ini
  }
  // Port tetap supaya setelan (disimpan per alamat) selalu ketemu lagi; bergeser hanya kalau dipakai program lain. 34599 dipakai untuk mencari room di LAN.
  // Dicek tanpa membuka port ke jaringan, supaya Windows Firewall tidak bertanya soal peluncur ini.
  static int Port(int p) { var pakai = System.Net.NetworkInformation.IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners(); for (; p < 34598; p++) { if (pakai.Any(q => q.Port == p)) continue; var t = new TcpListener(IPAddress.Loopback, p); try { t.ExclusiveAddressUse = true; t.Start(); return p; } catch (SocketException) { } finally { t.Stop(); } } throw new Exception("No free port is available."); }

  static Process Nyalakan(int port, string kunci) {
    var i = new ProcessStartInfo(Node(), "server.js") { WorkingDirectory = Isi, UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
    i.EnvironmentVariables["PORT"] = port.ToString(); i.EnvironmentVariables["HOST"] = Environment.GetEnvironmentVariable("RECON_HOST") ?? "0.0.0.0"; i.EnvironmentVariables["NO_OPEN"] = "1"; i.EnvironmentVariables["SIMPAN"] = Path.Combine(Data, "simpan"); i.EnvironmentVariables["KUNCI"] = kunci; i.EnvironmentVariables["CLOUDFLARED"] = Path.Combine(Isi, "cloudflared.exe"); i.EnvironmentVariables.Remove("NODE_OPTIONS"); if (File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "cheat.txt"))) i.EnvironmentVariables["KAS"] = "1"; else i.EnvironmentVariables.Remove("KAS");
    var siap = new ManualResetEventSlim(); var p = new Process { StartInfo = i, EnableRaisingEvents = true };
    p.OutputDataReceived += (s, e) => { if (e.Data == null) return; Catat(e.Data); if (e.Data == "SIAP") siap.Set(); }; bool sibuk = false; p.ErrorDataReceived += (s, e) => { if (e.Data == null) return; Catat(e.Data); if (e.Data.Contains("is in use")) sibuk = true; }; p.Exited += (s, e) => { p.WaitForExit(); siap.Set(); };
    p.Start(); Win.IkatUmur(p.Handle); p.BeginOutputReadLine(); p.BeginErrorReadLine();
    if (!siap.Wait(20000)) { p.Kill(); throw new Exception("The game server did not start."); }
    if (!p.HasExited) return p; if (sibuk) return null; throw new Exception("The game server stopped right away. An antivirus may be blocking it.");
  }
  static void Tampilkan(string url, string kunci) {
    bool ada; try { ada = Jendela.Ada(); } catch (Exception e) { Catat("WebView2: " + e.Message); ada = false; }
    if (ada) { Jendela.Jalan(url, kunci); return; }
    // Cadangan kalau WebView2 tidak ada: Edge tanpa bilah alamat, atau browser biasa.
    var edge = new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles }.Select(f => Path.Combine(Environment.GetFolderPath(f), @"Microsoft\Edge\Application\msedge.exe")).FirstOrDefault(File.Exists);
    if (edge != null) { bool terlihat = false; var p = Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "#k=" + kunci + "\" --user-data-dir=\"" + Path.Combine(Data, "edge") + "\" --no-first-run --start-fullscreen --disable-gpu-rasterization --autoplay-policy=no-user-gesture-required") { UseShellExecute = false }); Win.IkatUmur(p.Handle);
      // Edge bisa tetap hidup di latar setelah jendelanya ditutup, jadi yang dipantau jendelanya.
      for (int hilang = 0, n = 0; hilang < 4 && n < 120 && !p.HasExited; n++) { Thread.Sleep(500); if (p.HasExited) break; p.Refresh(); if (p.MainWindowHandle != IntPtr.Zero) { n = 0; hilang = 0; terlihat = true; } else if (terlihat) hilang++; }
      try { if (!p.HasExited) p.Kill(); } catch { } return; }
    Process.Start(url + "#k=" + kunci); MessageBox.Show("The game is open in your browser. Click OK when you are done playing.", Judul);
  }
}

class Muat : Form {
  int persen; public Exception Galat;
  string teks; public Muat(string t, Action<Action<int>> kerja) {
    teks = t;
    Text = Peluncur.Judul; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen; ClientSize = new Size(460, 150); BackColor = Peluncur.Gelap; DoubleBuffered = true; Icon = Peluncur.Ikon();
    Shown += (s, e) => Task.Run(() => { try { kerja(n => { if (n == persen) return; persen = n; try { BeginInvoke((Action)Invalidate); } catch { } }); } catch (Exception x) { Galat = x; } try { BeginInvoke((Action)Close); } catch { } });
  }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit; float s = g.DpiX / 96f;
    using (var f = new Font("Segoe UI", 17, FontStyle.Bold)) g.DrawString("Red Recon", f, Brushes.White, 26 * s, 24 * s);
    using (var f = new Font("Segoe UI", 10)) using (var b = new SolidBrush(Color.FromArgb(168, 176, 184))) g.DrawString(teks, f, b, 28 * s, 64 * s);
    using (var b = new SolidBrush(Color.FromArgb(44, 50, 56))) g.FillRectangle(b, 30 * s, 106 * s, Width - 60 * s, 6 * s); using (var b = new SolidBrush(Peluncur.Merah)) g.FillRectangle(b, 30 * s, 106 * s, (Width - 60 * s) * persen / 100f, 6 * s);
  }
  protected override void OnLoad(EventArgs e) { using (var g = CreateGraphics()) ClientSize = new Size((int)(460 * g.DpiX / 96), (int)(150 * g.DpiX / 96)); CenterToScreen(); base.OnLoad(e); }
}

class Jendela : Form {
  Microsoft.Web.WebView2.WinForms.WebView2 w; string url, kunci; int teman; bool pamit; string mode = "penuh", dulu = "maks"; Size ukuran = new Size(1280, 720);
  [MethodImpl(MethodImplOptions.NoInlining)] public static bool Ada() { Microsoft.Web.WebView2.Core.CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Peluncur.Isi, "jendela")); return !string.IsNullOrEmpty(Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString(null)); }
  [MethodImpl(MethodImplOptions.NoInlining)] public static void Jalan(string url, string kunci) { Application.Run(new Jendela(url, kunci)); }
  Jendela(string u, string k) {
    url = u; kunci = k; Text = Peluncur.Judul; BackColor = Color.Black; Icon = Peluncur.Ikon(); StartPosition = FormStartPosition.Manual; MinimumSize = new Size(640, 400); BacaLayar(); Layar(mode, Screen.FromPoint(Cursor.Position));
    w = new Microsoft.Web.WebView2.WinForms.WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black }; Controls.Add(w);
    Load += async (s, e) => { try { await Mulai(); } catch (Exception x) { Peluncur.Catat(x.ToString()); MessageBox.Show(this, "The game window could not be opened.\n\n" + x.Message, Peluncur.Judul); Close(); } };
    // Host menutup game: teman-temannya dikabari dulu, supaya mereka tidak menunggu sinyal yang tidak akan balik.
    FormClosing += async (s, e) => { if (pamit || e.CloseReason != CloseReason.UserClosing || teman <= 0) return; e.Cancel = true; if (MessageBox.Show(this, "There are still " + teman + " friends in your room. Closing the game disconnects them.\n\nClose now?", Peluncur.Judul, MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.Yes) return; pamit = true; Hide(); try { await Task.WhenAny(w.ExecuteScriptAsync("window.reconTutup&&reconTutup()"), Task.Delay(500)); } catch { } await Task.Delay(800); Close(); };
  }
  async Task Mulai() {
    // Panel dan tulisan digambar prosesor. Lewat kartu grafis, tiap jenis panel yang baru pertama muncul menghentikan gambar 0,3 sampai 0,8 detik.
    var o = new Microsoft.Web.WebView2.Core.CoreWebView2EnvironmentOptions(("--autoplay-policy=no-user-gesture-required --force_high_performance_gpu --disable-gpu-rasterization " + Environment.GetEnvironmentVariable("RECON_UJI")).Trim());
    var env = await Microsoft.Web.WebView2.Core.CoreWebView2Environment.CreateAsync(null, Path.Combine(Peluncur.Data, "profil"), o); await w.EnsureCoreWebView2Async(env);
    var c = w.CoreWebView2; var t = c.Settings; t.AreDefaultContextMenusEnabled = false; t.AreDevToolsEnabled = false; t.IsZoomControlEnabled = false; t.IsStatusBarEnabled = false; t.AreBrowserAcceleratorKeysEnabled = false; t.IsSwipeNavigationEnabled = false; t.IsPinchZoomEnabled = false;
    c.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(url, StringComparison.OrdinalIgnoreCase)) e.Cancel = true; }; c.NewWindowRequested += (s, e) => { e.Handled = true; };
    c.WebMessageReceived += (s, e) => { string m; try { m = e.TryGetWebMessageAsString(); } catch { return; } if (m == "layar") Ganti(mode == "penuh" ? dulu : "penuh"); else if (m.StartsWith("layar:")) Ganti(m.Substring(6)); else if (m == "tutup") BeginInvoke((Action)Close); else if (m.StartsWith("teman:")) int.TryParse(m.Substring(6), out teman); };
    c.ProcessFailed += (s, e) => { Peluncur.Catat("Jendela: " + e.ProcessFailedKind); if (e.ProcessFailedKind == Microsoft.Web.WebView2.Core.CoreWebView2ProcessFailedKind.RenderProcessExited) c.Reload(); };
    // Hanya mikrofon, dan hanya untuk halaman game sendiri. Ditanyakan sekali, jawaban "ya" diingat di mikrofon.txt.
    c.PermissionRequested += (s, e) => {
      if (e.PermissionKind != Microsoft.Web.WebView2.Core.CoreWebView2PermissionKind.Microphone || !e.Uri.StartsWith(url, StringComparison.OrdinalIgnoreCase)) { e.State = Microsoft.Web.WebView2.Core.CoreWebView2PermissionState.Deny; return; }
      try { e.SavesInProfile = false; } catch { } string f = Path.Combine(Peluncur.Data, "mikrofon.txt"); if (File.Exists(f)) { e.State = Microsoft.Web.WebView2.Core.CoreWebView2PermissionState.Allow; return; }
      var d = e.GetDeferral(); BeginInvoke((Action)(() => { try {
        bool ya = MessageBox.Show(this, "Turn on the microphone to talk with players in your room?\n\nYour voice is only sent while you hold the talk key, unless you choose Always on in Options, Voice chat.", "Red Recon", MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes;
        if (ya) try { File.WriteAllText(f, "ya"); } catch { } e.State = ya ? Microsoft.Web.WebView2.Core.CoreWebView2PermissionState.Allow : Microsoft.Web.WebView2.Core.CoreWebView2PermissionState.Deny;
      } finally { d.Complete(); w.Focus(); } }));
    };
    await c.AddScriptToExecuteOnDocumentCreatedAsync("window.reconLayar='" + mode + "'"); FormClosed += (s, e) => SimpanLayar();
    c.Navigate(url + "#k=" + kunci); w.Focus();
  }
  // Bentuk jendela: penuh = memenuhi layar tanpa bingkai, maks = jendela dimaksimalkan, jendela = jendela biasa. Diingat di layar.txt, bersama ukuran jendela biasa.
  static string BerkasLayar { get { return Path.Combine(Peluncur.Data, "layar.txt"); } }
  void BacaLayar() { try { var q = File.ReadAllText(BerkasLayar).Trim().Split(' '); if (Sah(q[0])) mode = q[0]; if (q.Length > 1 && Sah(q[1]) && q[1] != "penuh") dulu = q[1]; int a, b; if (q.Length > 3 && int.TryParse(q[2], out a) && int.TryParse(q[3], out b) && a >= 600 && b >= 340 && a < 16000 && b < 9000) ukuran = new Size(a, b); } catch { } }
  void SimpanLayar() { try { File.WriteAllText(BerkasLayar, mode + " " + dulu + " " + ukuran.Width + " " + ukuran.Height); } catch (Exception x) { Peluncur.Catat("Setelan layar tidak tersimpan: " + x.Message); } }
  static bool Sah(string m) { return m == "penuh" || m == "maks" || m == "jendela"; }
  void Ganti(string m) { if (!Sah(m)) return; if (m != mode) { Layar(m, Screen.FromControl(this)); SimpanLayar(); } w.ExecuteScriptAsync("window.reconLayar='" + mode + "';dispatchEvent(new Event('reconlayar'))"); w.Focus(); }
  protected override void OnResizeEnd(EventArgs e) { base.OnResizeEnd(e); if (mode == "jendela" && WindowState == FormWindowState.Normal) { ukuran = ClientSize; SimpanLayar(); } }      // hanya ukuran yang ditarik pemain sendiri
  // Resolusi atau monitor berganti selagi game terbuka: layar penuh ikut menyesuaikan.
  protected override void WndProc(ref Message m) { base.WndProc(ref m); if (m.Msg == 0x7E && mode == "penuh" && IsHandleCreated) BeginInvoke((Action)(() => { if (mode == "penuh" && WindowState != FormWindowState.Minimized) Bounds = Screen.FromControl(this).Bounds; })); }
  void Layar(string m, Screen di) {
    mode = m; if (m != "penuh") dulu = m; WindowState = FormWindowState.Normal;
    if (m == "penuh") { FormBorderStyle = FormBorderStyle.None; Bounds = di.Bounds; return; }
    FormBorderStyle = FormBorderStyle.Sizable; var a = di.WorkingArea; ClientSize = new Size(Math.Min(ukuran.Width, a.Width - 40), Math.Min(ukuran.Height, a.Height - 60)); Location = new Point(a.X + (a.Width - Width) / 2, a.Y + (a.Height - Height) / 2); if (m == "maks") WindowState = FormWindowState.Maximized;
  }
}

static class Win {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr a, string n); [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j, int k, IntPtr p, uint n); [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);
  static IntPtr job;
  // Server dan cloudflared ikut berhenti bersama aplikasi, juga kalau aplikasinya macet atau dimatikan paksa.
  public static void IkatUmur(IntPtr p) {
    job = CreateJobObject(IntPtr.Zero, null); int n = IntPtr.Size == 8 ? 144 : 112; var m = Marshal.AllocHGlobal(n); for (int i = 0; i < n; i++) Marshal.WriteByte(m, i, 0); Marshal.WriteInt32(m, 16, 0x2000);   // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if (!SetInformationJobObject(job, 9, m, (uint)n) || !AssignProcessToJobObject(job, p)) Peluncur.Catat("Job object gagal: " + Marshal.GetLastWin32Error()); Marshal.FreeHGlobal(m);
  }
}
