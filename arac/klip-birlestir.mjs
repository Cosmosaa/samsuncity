// Kareler + yazılar + seslendirme + müzik -> paylasim/samsun-city-tr.mp4
import { execFileSync } from "child_process"; import fs from "fs";
const FF = "E:/askergame/_araclar/ffmpeg/node_modules/ffmpeg-static/ffmpeg.exe", K = ".indir/klip/", OUT = "paylasim/samsun-city-tr.mp4";
// [sahne, süre, baştan atlanan sn]
const S = [["acilis", 3.2, 0.1], ["sahil", 1.6, 0.3], ["sokak", 1.5, 0.3], ["cadde", 1.4, 0.3], ["tram", 2.2, 0.1], ["gaz", 1.5, 0.4], ["arka", 2.1, 0.3], ["mahalle", 2.4, 0.2], ["iskele", 5.1, 0]], top = S.reduce((a, s) => a + s[1], 0), at = (n) => S.slice(0, S.findIndex((s) => s[0] === n)).reduce((a, s) => a + s[1], 0);
// Seslendirme: [kayıttaki baş, son, klipteki an]
const C = [[0, 2.76, 0.15], [2.88, 4.06, 3.3], [4.16, 6.56, 4.85], [6.64, 8.26, 7.85], [8.34, 10.54, 9.95], [10.7, 12.56, 13.6], [12.84, 14.06, 16.2], [14.24, 16.77, 17.75]];
const a = ["-v", "error", "-y"], f = []; let n = 0;
S.forEach(([ad, sn, bas], i) => {
  a.push("-framerate", "30", "-start_number", Math.round(bas * 30), "-t", sn, "-i", `${K}${ad}/%04d.jpg`); f.push(`[${n++}]setpts=PTS-STARTPTS,format=yuv444p[b${i}]`);
  a.push("-loop", "1", "-framerate", "30", "-t", sn, "-i", `${K}y-${ad}.png`); const g = ad === "iskele" ? 0.25 : i ? 0.04 : 0; f.push(i ? `[${n++}]format=rgba,fade=t=in:st=${g}:d=0.15:alpha=1[y${i}]` : `[${n++}]format=rgba[y${i}]`, `[b${i}][y${i}]overlay=0:'if(lt(t,${i ? g + 0.2 : 0}),36*(1-(t-${g})/.2),0)':shortest=1,setsar=1[z${i}]`);
});
a.push("-loop", "1", "-framerate", "30", "-t", top, "-i", K + "y-rozet.png", "-loop", "1", "-framerate", "30", "-t", top, "-i", K + "y-soru.png");
f.push(S.map((_, i) => `[z${i}]`).join("") + `concat=n=${S.length}:v=1[v0]`, `[v0][${n++}]overlay=shortest=1[v1]`, `[${n++}]format=rgba,fade=t=in:st=17.7:d=0.2:alpha=1[so]`, `[v1][so]overlay=enable='gte(t,17.7)':shortest=1,format=yuv420p[v]`);
const m = n; a.push("-i", K + "ses/muzik.wav", "-i", K + "ses/deniz.wav", "-i", K + "ses/motor.wav", "-i", K + "ses/ham.mp3");
f.push(`[${m}]aresample=48000,volume=.62[m]`, `[${m + 1}]aresample=48000,volume='if(lt(t,4.8)+gt(t,15.9),.22,.03)':eval=frame[d]`, `[${m + 2}]aresample=48000,volume=.34,adelay=9850:all=1[o]`, `[m][d][o]amix=inputs=3:duration=first:normalize=0,aformat=channel_layouts=stereo,apad=whole_dur=${top}[g]`);
f.push(`[${m + 3}]aresample=48000,asplit=${C.length}${C.map((_, i) => `[h${i}]`).join("")}`); C.forEach(([b, s, t], i) => f.push(`[h${i}]atrim=${b}:${s},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${(s - b - 0.05).toFixed(3)}:d=0.05,adelay=${Math.round(t * 1000)}:all=1[l${i}]`));
f.push(`${C.map((_, i) => `[l${i}]`).join("")}amix=inputs=${C.length}:duration=longest:normalize=0,highpass=f=80,loudnorm=I=-15:TP=-2,aresample=48000,apad=whole_dur=${top},aformat=channel_layouts=stereo,asplit[t1][t2]`, `[g][t1]sidechaincompress=threshold=.02:ratio=7:attack=20:release=300[h]`, `[h][t2]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,afade=t=out:st=${top - 0.7}:d=0.7,aresample=48000[a]`);
a.push("-filter_complex", f.join(";"), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-maxrate", "14M", "-bufsize", "20M", "-threads", "4", "-profile:v", "high", "-r", "30", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-t", top, "-movflags", "+faststart", OUT);
execFileSync(FF, a.map(String), { stdio: "inherit" }); console.log(OUT, top.toFixed(2));
