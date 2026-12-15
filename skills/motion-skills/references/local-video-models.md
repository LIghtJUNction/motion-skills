# Local video models · 本地视频模型

This is a shot-level tool reference, not a style preset, installer, or claim that every model runs at 1080p on every 8 GB GPU. Use an enhancement only when it solves one visible or audible problem. If the original already works, leave it alone.

这是按镜头选用的工具表，不是默认风格、安装脚本或显存保证。先描述一个看得见或听得出的缺陷，再选一个工具。如果原片已经够好，不处理。

## Select one tool · 一项问题选一个工具

| Task / 用途 | Local option / 工具 | Use and stop condition / 使用边界 |
| --- | --- | --- |
| Detect cuts / 找切点 | [TransNet V2](https://github.com/soCzech/TransNetV2/tree/master/inference-pytorch) | Uses 48 × 27 RGB frames. Review fades and flashes against the edit; never interpolate or carry temporal state across a confirmed cut. 用缩略帧找切点；闪光和淡入淡出要人工核对，跨切点不补帧、不传递时序状态。 |
| Human alpha matte / 人像软边抠像 | [Robust Video Matting MobileNetV3](https://github.com/PeterL1n/RobustVideoMatting) | For people, not generic objects. Check hair, motion blur and occlusion on moving footage; preserve the original plate. 只抠人；检查发丝、遮挡和边缘闪动。可做真人身前身后的代码合成。上游代码 GPL-3.0，不直接复制进仓库。 |
| Track an object mask / 跟踪物体遮罩 | [SAM 2.1 Tiny](https://github.com/facebookresearch/sam2) | Prompt points or boxes per shot. Try CPU offload for frames/state if needed. A segmentation mask is not a hair-quality alpha matte. 按镜头用点或框指定物体；必要时把帧或状态卸载到内存，不把二值遮罩当发丝透明度。 |
| Reduce video noise / 视频时序降噪 | [FastDVDnet](https://github.com/m-tassano/fastdvdnet) | Test on nearby frames within the same shot; compare rain, skin and intentional grain. 用邻帧辅助清理随机噪声；把雨丝、皮肤纹理或刻意保留的颗粒一并抹掉就回退。 |
| Upscale a soft source / 低清素材放大 | [Real-ESRGAN general-x4v3](https://github.com/xinntao/Real-ESRGAN/blob/master/docs/model_zoo.md) | Lightweight PyTorch checkpoint; try a 2× output scale with tiling. This checkpoint is not a stock NCNN Vulkan model. Check temporal shimmer and skin texture; do not upscale newly rendered text. 从 2× 输出和分块开始，核对闪烁和皮肤；别用它重做字幕。 |
| Interpolate motion / 慢动作补帧 | [Practical RIFE](https://github.com/hzwer/ECCV2022-RIFE), 4.22 Lite | Use only for useful slow motion or cadence changes. Do not assume that the Lite checkpoint ships in a given Vulkan build. Check hands, rain and occlusion; rerender native motion graphics instead when possible. 只给需要的镜头补帧，检查手指、雨滴和遮挡；代码素材能原生重渲染就不补帧。 |
| Estimate optical flow / 估计光流 | [Torchvision RAFT Small](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.optical_flow.raft_small.html) | About 0.99M parameters. Use low-resolution flow as input for an effect; validate edges and occlusion. It does not directly stabilize a shot or track identities. 可以辅助粒子贴合实拍运动，本身不是稳像或长期追踪器。 |
| Deblur a still / 静帧去运动模糊 | [NAFNet GoPro width32](https://github.com/megvii-research/NAFNet) | Try on a cover or critical still. No temporal guarantee; no batch video preset. 优先救封面或关键帧，整段逐帧跑会有闪动风险。 |
| Clean dialogue / 清理对白底噪 | [RNNoise](https://github.com/xiph/rnnoise) or [DeepFilterNet](https://github.com/Rikorose/DeepFilterNet) | CPU options. Pick one and apply only to the dialogue stem. Listen for word endings, breaths and noise modulation. 只清对白分轨，不碰歌曲、音乐母带或环境声；听清尾字和换气有没有被吃掉。 |

### Keep experiments separate · 实验项不作默认

- [Video Depth Anything Small](https://github.com/DepthAnything/Video-Depth-Anything): use relative depth for a short fog, occlusion or parallax shot. Upstream reports 6.8 GB FP16 on A100 for a 32-frame 518 × 518 test; that is not a laptop benchmark. Lower inference resolution and check depth flicker. 可做景深雾和远近遮挡，显存接近上限；先降推理分辨率，只在短镜头试。
- [SeedVR2 3B low-VRAM configuration](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler): an experimental alternative when framewise upscaling shimmers. Quantization, block swapping and tiled VAE reduce peak VRAM but incur RAM and runtime costs. Check invented texture and identity drift; do not use by default or run multiple jobs on an 8 GB device. 只救值得抢救的短镜头，不默认跑整片；注意编造纹理、身份变化和内存压力。
- For JPEG covers or graphics only, [FBCNN Color](https://github.com/jiaxi-jiang/FBCNN) is an artifact-removal candidate, not a general H.264/HEVC restoration model. 对 JPEG 封面试去块，不把它当视频编码修复器。
- The [Zero-DCE++ upstream code](https://github.com/Li-Chongyi/Zero-DCE_extension#license) is marked for noncommercial research. Do not add it to a monetized workflow. 暗光先对比正常调色和降噪，不把该研究代码放进变现流程。

## Verify on the intended device · 在目标设备验收

1. Keep an untouched local original. Pick 5–10 seconds including the difficult motion, texture, occlusion or dialogue. Confirm shot cuts, then compare **original, simple baseline, and one-model result** at the same playback rate, resolution, sound level and delivery encoding. 先截 5–10 秒，原片、非 AI 基线、单模型版同条件对照。
2. On 8 GB, start with one GPU job and a small input, tile or temporal window as appropriate. Log model release/checkpoint, input and output size, clip duration, wall time, peak VRAM and host RAM. If memory is tight, reduce the workload or fall back. A small checkpoint does not imply a small activation footprint. 单任务、小窗口起步；记录实际峰值，不拿权重体积冒充显存。
3. Watch at normal speed and delivery size. Roll back if you see shimmer, seams, invented texture, bad occlusion or timing drift, or hear worse speech. Rerender text and code overlays at delivery resolution after any source treatment; check frame rate, duration and A/V sync. 原速复查，不只挑好看的定格；字幕、图形最后原生渲染。
4. Keep the chosen tools optional and outside the base dependency list. Pin the upstream source and check the code and weight terms before redistribution or commercial use. Do not bundle weights or upload footage, masks, derived frames, audio or reports. Follow [private-reference handling](private-reference-boundary.md). 无默认下载、无权重打包，私有素材及派生物不上传。
