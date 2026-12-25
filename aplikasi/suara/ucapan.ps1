# Merekam tiap kalimat di ucapan.json dengan suara Inggris bawaan Windows ke berkas WAV. Dipanggil oleh ucapan.py.
param([string]$Daftar, [string]$Ke)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$tugas = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0].MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$suara = @{}; foreach ($v in [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices) { if ($v.Language -eq 'en-US') { $suara[$v.DisplayName.Split(' ')[1]] = $v } }
$s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
foreach ($b in Get-Content -Encoding UTF8 $Daftar) {
  $q = $b.Split('|'); $s.Voice = $suara[$q[1]]
  $ssml = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><prosody rate="' + $q[2] + '" pitch="' + $q[3] + '">' + $q[4] + '</prosody></speak>'
  $t = $tugas.Invoke($null, @($s.SynthesizeSsmlToStreamAsync($ssml))); $t.Wait(); $a = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($t.Result); $f = [System.IO.File]::Create((Join-Path $Ke ($q[0] + '.wav'))); $a.CopyTo($f); $f.Close(); $a.Dispose()
}
