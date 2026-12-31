#!/bin/bash
# frames to film: a soft bloom on the lamps, a touch of contrast and grain. bash film.sh FRAMES_DIR OUT_NAME first_frame [last still]
D=$1; O=$2; F=${3:-6}; L=$4; G="format=gbrp,split[a][b];[b]curves=all='0/0 .72/0 1/1',gblur=sigma=14[c];[a][c]blend=all_mode=screen:all_opacity=.55,format=yuv444p,eq=contrast=1.05:saturation=1.05:gamma=.98"
ffmpeg -y -loglevel error -framerate 24 -start_number $F -i $D/%04d.png -filter_complex "[0:v]$G,noise=alls=3:allf=t,format=yuv420p" -c:v libx264 -preset slow -crf ${CRF:-22} -profile:v high -movflags +faststart -an $O.mp4
N=$(ls $D/*.png | sort | tail -1); ffmpeg -y -loglevel error -i $(printf "$D/%04d.png" $F) -filter_complex "[0:v]$G" -frames:v 1 /tmp/f0.png; ffmpeg -y -loglevel error -i ${L:-$N} -filter_complex "[0:v]${G/sigma=14/sigma=${SG:-14}}" -frames:v 1 /tmp/f1.png
cwebp -quiet -q 78 /tmp/f0.png -o $O-0.webp 2>/dev/null || convert /tmp/f0.png -quality 78 $O-0.webp; convert /tmp/f1.png -quality 84 $O-1.webp; ls -la $O*
