// The client of Jade Walking Studio for Windows. When it starts it looks for the newest version, fetches only the files that changed, checks every one of them, and opens the game in a window of its own.
// Built by client/build.mjs with the compiler that is part of Windows (C# 5, .NET Framework 4.x), so nothing has to be installed.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("Jade Walking Studio")]
[assembly: AssemblyProduct("Jade Walking Studio")]
[assembly: AssemblyDescription("Starts the game and keeps it up to date")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace Jade
{
    /// <summary>One file of the game: where it goes, what it has to be, and where it lies packed.</summary>
    public class Item { public string path; public string sha256; public long size; public string at; public long packed; /** belongs to the player once it is there: never replaced, never removed */ public bool once; }
    public class Self { public string sha256; public string at; public long size; }
    public class Manifest { public string version; public string start; public string news; public Self client; public List<Item> files; }

    static class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            var o = new Options(args);
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12 | (SecurityProtocolType)12288;
            ServicePointManager.DefaultConnectionLimit = 8;
            bool first; var name = "JadeWalkingStudio-" + Tools.Hash(Encoding.UTF8.GetBytes(o.Root.ToLowerInvariant())).Substring(0, 16); var one = new Mutex(true, name, out first);
            // started by the client that was just replaced: that one needs a moment to go
            for (int n = 0; !first && o.Again && n < 40; n++) { one.Dispose(); Thread.Sleep(250); one = new Mutex(true, name, out first); }
            using (one)
            {
                if (!first) { if (o.Quiet) { Console.WriteLine("already running"); return 3; } MessageBox.Show("Jade Walking Studio is already starting.", "Jade Walking Studio"); return 3; }
                if (o.Quiet) { var u = new Updater(o, (t, k) => { }); try { var r = u.Run(CancellationToken.None).GetAwaiter().GetResult(); Console.WriteLine(r); if (o.Play) u.Start(); return u.Again ? 10 : 0; } catch (Exception e) { Console.WriteLine("FAILED " + e.GetBaseException().Message); return 1; } }
                Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new Window(o)); return 0;
            }
        }
    }

    /// <summary>--root folder, --from address, --quiet (no window), --no-play, --away (the window outside the screen), --again (after a change of the client). Only for trying it out; players need none of them.</summary>
    public class Options
    {
        public string Root, From = Built.From; public bool Quiet, Away, Again, Play = true;
        public Options(string[] a)
        {
            Root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Jade Walking Studio");
            for (int i = 0; i < a.Length; i++) { if (a[i] == "--root" && i + 1 < a.Length) Root = Path.GetFullPath(a[++i]); else if (a[i] == "--from" && i + 1 < a.Length) From = a[++i]; else if (a[i] == "--quiet") Quiet = true; else if (a[i] == "--no-play") Play = false; else if (a[i] == "--away") Away = true; else if (a[i] == "--again") Again = true; }
            var u = new Uri(From); if (u.Scheme != "https" && !(u.Scheme == "http" && u.IsLoopback)) throw new ArgumentException("Updates only come over a secure connection.");
        }
    }

    public static class Tools
    {
        public static string Hash(byte[] b) { using (var h = SHA256.Create()) return Hex(h.ComputeHash(b)); }
        public static string Hash(string file) { using (var h = SHA256.Create()) using (var s = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read, 1 << 20)) return Hex(h.ComputeHash(s)); }
        static string Hex(byte[] b) { return BitConverter.ToString(b).Replace("-", "").ToLowerInvariant(); }
        /// <summary>A path of the list, inside the folder of the game and nowhere else.</summary>
        public static string Inside(string root, string path)
        {
            if (string.IsNullOrEmpty(path) || path.Length > 200 || path.Contains(":") || path.Contains("\\") || path.StartsWith("/") || path.Split('/').Any(p => p == "" || p == "." || p == ".." || p.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 || p.TrimEnd('.', ' ') != p)) throw new InvalidDataException("The list of files names a place outside the game: " + path);
            var full = Path.GetFullPath(Path.Combine(root, path.Replace('/', Path.DirectorySeparatorChar))); if (!full.StartsWith(Path.GetFullPath(root).TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("The list of files names a place outside the game: " + path); return full;
        }
        public static string Size(double b) { return b >= 1e9 ? (b / 1e9).ToString("0.0") + " GB" : b >= 1e6 ? (b / 1e6).ToString("0") + " MB" : Math.Max(1, b / 1e3).ToString("0") + " KB"; }
    }

    public class Updater
    {
        readonly Options o; readonly Action<string, double> say; readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 1 << 26 };
        string Game { get { return Path.Combine(o.Root, "game"); } }
        string New { get { return Path.Combine(o.Root, "new"); } }
        string Have { get { return Path.Combine(o.Root, "installed.json"); } }
        string Next { get { return Path.Combine(o.Root, "next.json"); } }
        /// <summary>The client itself was replaced and has to be started again.</summary>
        public bool Again; public Manifest Now;
        public Updater(Options o, Action<string, double> say) { this.o = o; this.say = say; }

        Manifest Read(string file) { try { return File.Exists(file) ? json.Deserialize<Manifest>(File.ReadAllText(file, Encoding.UTF8)) : null; } catch (Exception) { return null; } }
        void Write(string file, object what) { var t = file + ".tmp"; File.WriteAllText(t, json.Serialize(what), new UTF8Encoding(false)); if (File.Exists(file)) File.Replace(t, file, null); else File.Move(t, file); }
        bool There(Item f, Dictionary<string, Item> have) { Item h; if (f.once && File.Exists(Tools.Inside(Game, f.path))) return true; if (!have.TryGetValue(f.path, out h) || h.sha256 != f.sha256) return false; var i = new FileInfo(Tools.Inside(Game, f.path)); return i.Exists && i.Length == f.size; }
        static Dictionary<string, Item> Map(Manifest m) { var d = new Dictionary<string, Item>(StringComparer.OrdinalIgnoreCase); if (m != null && m.files != null) foreach (var f in m.files) d[f.path] = f; return d; }

        /// <summary>Brings everything up to date. Gives a sentence about what it did.</summary>
        public async Task<string> Run(CancellationToken stop)
        {
            Directory.CreateDirectory(Game); Directory.CreateDirectory(New);
            // the last time it was switched off while the new files were being put in place: finish that first
            var half = Read(Next); if (half != null && half.files != null && half.files.All(f => There(f, Map(Read(Have))) || File.Exists(Path.Combine(New, f.sha256)))) Switch(half); else if (File.Exists(Next)) File.Delete(Next);
            Now = Read(Have); Manifest m = null; string trouble = null; say("Looking for a new version", -1);
            for (int n = 0; n < 3 && m == null; n++) { try { m = json.Deserialize<Manifest>(Encoding.UTF8.GetString(await Bytes(o.From + "latest/download/manifest.json", stop))); if (m == null || m.files == null || m.files.Count == 0 || string.IsNullOrEmpty(m.start)) { m = null; trouble = "The list of files is damaged."; } } catch (OperationCanceledException) { if (stop.IsCancellationRequested) throw; trouble = "No answer."; } catch (Exception e) { trouble = e.GetBaseException().Message; } if (m == null && n < 2) await Task.Delay(500 << n, stop); }
            if (m == null) { if (Whole(Now)) return "offline " + Now.version; throw new IOException("The game could not be downloaded. Please check your internet connection and try again.\n\n" + trouble); }
            foreach (var f in m.files) Tools.Inside(Game, f.path); Tools.Inside(Game, m.start);
            if (await Renew(m, stop)) { Again = true; return "client renewed"; }
            var have = Map(Now); var need = m.files.Where(f => !There(f, have)).ToList(); if (need.Count == 0 && Now != null && Now.version == m.version) { Clean(); return "up to date " + m.version; }
            var room = new DriveInfo(Path.GetPathRoot(Path.GetFullPath(o.Root))).AvailableFreeSpace; var want = need.Where(f => !File.Exists(Path.Combine(New, f.sha256))).Sum(f => f.size + f.packed); if (room < want + 200000000L) throw new IOException("There is not enough room on the disk: " + Tools.Size(want + 2e8) + " are needed, " + Tools.Size(room) + " are free.");
            await Fetch(m, need, stop); say("Putting the new files in place", 1); Write(Next, m); Switch(m); Now = m; Clean(); return "updated to " + m.version + ", files " + need.Count;
        }
        bool Whole(Manifest m) { return m != null && m.files != null && m.files.All(f => There(f, Map(m))); }

        async Task Fetch(Manifest m, List<Item> need, CancellationToken stop)
        {
            long all = Math.Max(1, need.GroupBy(f => f.sha256).Sum(g => g.First().packed)), done = 0; var clock = Stopwatch.StartNew(); var gate = new SemaphoreSlim(4); var text = (Now == null ? "Downloading" : "Updating to") + " version " + m.version; var last = 0L; var fast = 0.0; var lockOn = new object();
            Action<long> more = n => { long d = Interlocked.Add(ref done, n); lock (lockOn) { if (clock.ElapsedMilliseconds - last < 120 && d < all) return; last = clock.ElapsedMilliseconds; fast = d / Math.Max(.2, clock.Elapsed.TotalSeconds); } say(text + "  \u00b7  " + Tools.Size(d) + " of " + Tools.Size(all) + "  \u00b7  " + Tools.Size(fast) + "/s", Math.Min(1, (double)d / all)); };
            using (var any = CancellationTokenSource.CreateLinkedTokenSource(stop)) { var jobs = need.GroupBy(f => f.sha256).Select(g => g.First()).Select(async f => { await gate.WaitAsync(any.Token); try { await One(f, more, any.Token); } catch (Exception) { any.Cancel(); throw; } finally { gate.Release(); } }).ToList(); try { await Task.WhenAll(jobs); } catch (Exception) { var real = jobs.Where(j => j.IsFaulted).Select(j => j.Exception.GetBaseException()).FirstOrDefault(e => !(e is OperationCanceledException)); if (real != null) throw real; throw; } }
        }
        /// <summary>One file: goes on where it stopped, unpacks it, and keeps it only when it is exactly what the list says.</summary>
        async Task One(Item f, Action<long> more, CancellationToken stop)
        {
            var good = Path.Combine(New, f.sha256); if (File.Exists(good)) { more(f.packed); return; } var part = good + ".part"; long counted = 0; Exception why = null;
            for (int n = 0; n < 5; n++)
            {
                if (n > 0) await Task.Delay(400 << n, stop);
                try
                {
                    long from = File.Exists(part) ? new FileInfo(part).Length : 0; if (from > f.packed) { File.Delete(part); from = 0; } if (from < f.packed || f.packed == 0)
                    {
                        var q = Ask(o.From + "download/" + f.at); if (from > 0) q.AddRange(from);
                        using (stop.Register(() => q.Abort())) using (var a = (HttpWebResponse)await q.GetResponseAsync())
                        {
                            if (from > 0 && a.StatusCode != HttpStatusCode.PartialContent) from = 0; more(from - counted); counted = from;
                            using (var s = a.GetResponseStream()) using (var w = new FileStream(part, from > 0 ? FileMode.Append : FileMode.Create, FileAccess.Write, FileShare.None, 1 << 17)) { s.ReadTimeout = 30000; var b = new byte[1 << 17]; int k; while ((k = await Read(s, b, stop)) > 0) { w.Write(b, 0, k); counted += k; more(k); if (counted > f.packed) throw new InvalidDataException("A file is longer than it should be."); } }
                        }
                    }
                    else { more(from - counted); counted = from; }
                    if (new FileInfo(part).Length != f.packed) throw new IOException("The connection was cut.");
                    var t = good + ".tmp"; await Task.Run(() => { using (var i = File.OpenRead(part)) using (var g = new GZipStream(i, CompressionMode.Decompress)) using (var w = File.Create(t)) { var b = new byte[1 << 17]; int k; long sum = 0; while ((k = g.Read(b, 0, b.Length)) > 0) { sum += k; if (sum > f.size) throw new InvalidDataException("A file is longer than it should be."); w.Write(b, 0, k); } } }, stop);
                    if (new FileInfo(t).Length != f.size || await Task.Run(() => Tools.Hash(t)) != f.sha256) { File.Delete(t); throw new InvalidDataException("A file arrived damaged."); }
                    File.Move(t, good); File.Delete(part); return;
                }
                catch (InvalidDataException e) { why = e; if (File.Exists(part)) File.Delete(part); more(-counted); counted = 0; }
                catch (Exception e) { if (stop.IsCancellationRequested) throw new OperationCanceledException(); why = e; }
            }
            throw new IOException("A file could not be downloaded. " + why.GetBaseException().Message);
        }
        static async Task<int> Read(Stream s, byte[] b, CancellationToken stop) { var r = s.ReadAsync(b, 0, b.Length, stop); if (await Task.WhenAny(r, Task.Delay(30000, stop)) != r) { stop.ThrowIfCancellationRequested(); throw new IOException("The connection fell silent."); } return await r; }

        /// <summary>Everything is there and checked: puts it in place. Can be repeated after a power cut.</summary>
        void Switch(Manifest m)
        {
            var was = Read(Have); var have = Map(was); var count = m.files.GroupBy(f => f.sha256).ToDictionary(g => g.Key, g => g.Count());
            foreach (var f in m.files) { if (There(f, have)) continue; var to = Tools.Inside(Game, f.path); Directory.CreateDirectory(Path.GetDirectoryName(to)); var from = Path.Combine(New, f.sha256); if (!File.Exists(from)) { if (File.Exists(to) && new FileInfo(to).Length == f.size && Tools.Hash(to) == f.sha256) continue; throw new IOException("A new file is missing."); } if (File.Exists(to)) File.Delete(to); if (count[f.sha256] > 1) File.Copy(from, to); else File.Move(from, to); }
            // what this version no longer has; only files that the client put there itself
            var keep = Map(m); if (was != null) foreach (var f in have.Values) if (!f.once && !keep.ContainsKey(f.path)) { try { File.Delete(Tools.Inside(Game, f.path)); } catch (Exception) { } }
            Write(Have, m); File.Delete(Next);
        }
        void Clean() { try { foreach (var f in Directory.GetFiles(New)) File.Delete(f); } catch (Exception) { } }

        /// <summary>A newer client: takes the place of this one.</summary>
        async Task<bool> Renew(Manifest m, CancellationToken stop)
        {
            var me = Assembly.GetExecutingAssembly().Location; var old = me + ".old"; try { if (File.Exists(old)) File.Delete(old); } catch (Exception) { } if (m.client == null || string.IsNullOrEmpty(m.client.sha256) || Tools.Hash(me) == m.client.sha256) return false;
            try { say("Updating the client", -1); var b = await Bytes(o.From + "download/" + m.client.at, stop); if (Tools.Hash(b) != m.client.sha256) return false; var t = me + ".new"; File.WriteAllBytes(t, b); File.Move(me, old); try { File.Move(t, me); } catch (Exception) { File.Move(old, me); throw; } return true; }
            catch (OperationCanceledException) { throw; } catch (Exception) { return false; }
        }

        HttpWebRequest Ask(string url) { var q = (HttpWebRequest)WebRequest.Create(url); q.UserAgent = "JadeWalkingStudio-Client"; q.Timeout = 15000; q.ReadWriteTimeout = 30000; q.AllowAutoRedirect = true; q.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore); return q; }
        async Task<byte[]> Bytes(string url, CancellationToken stop) { var q = Ask(url); var g = q.GetResponseAsync(); if (await Task.WhenAny(g, Task.Delay(15000, stop)) != g) { q.Abort(); var quiet = g.ContinueWith(x => { var e = x.Exception; }, TaskContinuationOptions.OnlyOnFaulted); stop.ThrowIfCancellationRequested(); throw new IOException("No answer."); } using (var a = await g) using (var s = a.GetResponseStream()) using (var w = new MemoryStream()) { var b = new byte[1 << 16]; int k; while ((k = await Read(s, b, stop)) > 0) { w.Write(b, 0, k); if (w.Length > 1 << 26) throw new InvalidDataException("The answer is too long."); } return w.ToArray(); } }

        /// <summary>Opens the game in a window of its own, with its own settings.</summary>
        public void Start()
        {
            var page = new Uri(Tools.Inside(Game, Now.start)).AbsoluteUri; var home = Path.Combine(o.Root, "window"); foreach (var exe in Browsers()) { try { Process.Start(new ProcessStartInfo(exe, "--app=\"" + page + "\" --user-data-dir=\"" + home + "\" --no-first-run --no-default-browser-check --start-maximized --autoplay-policy=no-user-gesture-required") { UseShellExecute = false }); return; } catch (Exception) { } } Process.Start(new ProcessStartInfo(page) { UseShellExecute = true });
        }
        static IEnumerable<string> Browsers()
        {
            var L = new List<string>(); foreach (var f in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData }) foreach (var p in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" }) L.Add(Path.Combine(Environment.GetFolderPath(f), p)); return L.Where(File.Exists).OrderBy(p => p.EndsWith("msedge.exe") ? 0 : 1);
        }
    }

    /// <summary>The small window: what is happening, how far it is, and what is new.</summary>
    public class Window : Form
    {
        readonly Options o; readonly CancellationTokenSource stop = new CancellationTokenSource(); string text = "Starting", news = "", problem = null; double k = -1, shown = 0, phase = 0; readonly System.Windows.Forms.Timer beat = new System.Windows.Forms.Timer { Interval = 16 }; readonly Button again, play; Updater u;
        public Window(Options o)
        {
            this.o = o; Text = "Jade Walking Studio"; ClientSize = new Size(620, 330); FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = o.Away ? FormStartPosition.Manual : FormStartPosition.CenterScreen; if (o.Away) { Location = new Point(-6000, -6000); ShowInTaskbar = false; } BackColor = Color.FromArgb(18, 13, 38); ForeColor = Color.White; DoubleBuffered = true; AutoScaleMode = AutoScaleMode.Dpi; Font = new Font("Segoe UI", 10f); try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (Exception) { }
            again = Make("Try again", 1); play = Make("Play without updating", 0); again.Click += (s, e) => Go(); play.Click += (s, e) => { u.Start(); Close(); };
            beat.Tick += (s, e) => { phase += .016; shown += (Math.Max(0, k) - shown) * .18; Invalidate(); }; beat.Start(); Shown += (s, e) => Go(); FormClosing += (s, e) => stop.Cancel();
        }
        Button Make(string t, int n) { var b = new Button { Text = t, Size = new Size(190, 38), Location = new Point(620 - 34 - 190 - (1 - n) * 204, 270), FlatStyle = FlatStyle.Flat, BackColor = n == 1 ? Color.FromArgb(224, 37, 127) : Color.FromArgb(48, 40, 84), ForeColor = Color.White, Visible = false, Cursor = Cursors.Hand }; b.FlatAppearance.BorderSize = 0; Controls.Add(b); return b; }
        async void Go()
        {
            problem = null; again.Visible = play.Visible = false; k = -1; u = new Updater(o, (t, q) => { text = t; k = q; });
            try
            {
                var r = await Task.Run(() => u.Run(stop.Token)); if (u.Again) { Process.Start(new ProcessStartInfo(Application.ExecutablePath, string.Join(" ", Environment.GetCommandLineArgs().Skip(1).Where(a => a != "--again").Concat(new[] { "--again" }).Select(a => "\"" + a + "\""))) { UseShellExecute = false }); Environment.Exit(0); }
                news = u.Now.news ?? ""; k = 1; text = r.StartsWith("offline") ? "No connection. Starting version " + u.Now.version + "." : "Version " + u.Now.version + " is ready. Have fun!"; await Task.Delay(r.StartsWith("up to date") ? 700 : 1500); if (o.Play) u.Start(); Close();
            }
            catch (OperationCanceledException) { }
            catch (Exception e) { problem = e.GetBaseException().Message; text = "That did not work."; k = 0; again.Visible = true; play.Visible = u.Now != null && u.Now.files != null; }
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit; var s = ClientSize.Width / 620f; g.ScaleTransform(s, s);
            using (var b = new LinearGradientBrush(new Rectangle(0, 0, 620, 330), Color.FromArgb(58, 20, 92), Color.FromArgb(14, 11, 32), 65f)) g.FillRectangle(b, 0, 0, 620, 330);
            using (var f = new Font("Segoe UI", 26f, FontStyle.Bold)) using (var w = new SolidBrush(Color.White)) g.DrawString("Jade Walking Studio", f, w, 30, 34); using (var p = new Pen(Color.FromArgb(255, 79, 163), 3)) g.DrawLine(p, 36, 90, 150, 90);
            using (var f = new Font("Segoe UI", 10.5f)) using (var w = new SolidBrush(Color.FromArgb(206, 198, 232))) g.DrawString(problem ?? news, f, w, new RectangleF(33, 106, 554, 96));
            using (var f = new Font("Segoe UI", 10.5f)) using (var w = new SolidBrush(Color.White)) g.DrawString(text, f, w, 33, 212);
            if (problem != null) return; using (var b = new SolidBrush(Color.FromArgb(52, 44, 88))) Bar(g, b, 36, 246, 548); using (var b = new LinearGradientBrush(new Rectangle(30, 240, 560, 24), Color.FromArgb(255, 79, 163), Color.FromArgb(70, 214, 255), 0f)) { if (k < 0) { var x = (float)((Math.Sin(phase * 2.2) * .5 + .5) * (548 - 130)); Bar(g, b, 36 + x, 246, 130); } else if (shown > .004) Bar(g, b, 36, 246, (float)Math.Max(10, 548 * shown)); }
        }
        static void Bar(Graphics g, Brush b, float x, float y, float w) { using (var p = new GraphicsPath()) { p.AddArc(x, y, 10, 10, 90, 180); p.AddArc(x + w - 10, y, 10, 10, 270, 180); p.CloseFigure(); g.FillPath(b, p); } }
    }
}
