import {writeFileSync} from 'node:fs';
const beat=60/144;
const definitions=[
 [0,4,'origin','One cut-corner page opens from its thin edge into a substantial object.','hero'],
 [4,5,'paper-cut','The same silhouette becomes a flat printed area with one clean incision.','paper'],
 [5,6,'metal-cut','A matched metallic page turns in a large studio reflection.','metal'],
 [6,7,'pixel-cut','The page breaks into individually registered square samples.','pixel'],
 [7,8,'type-cut','The page shape yields to the first RAM letterform.','ram-flash'],
 [8,12,'ram-type','RAM is assembled from coherent horizontal bands and settles to one word.','ram-type'],
 [12,16,'working-set','A focal page changes slots while adjacent pages reflow around it.','ram-grid'],
 [16,20,'page-weave','Two occupied regions open a gap, pass one page, and close behind it.','ram-weave'],
 [20,22,'address-detail','A close view makes a local page exchange occupy the full picture.','ram-detail'],
 [22,24,'page-release','One active page leaves its neighbors and becomes the next match-cut anchor.','ram-release'],
 [24,28,'vram-type','Parallel RGB bands reconstruct the single VRAM word.','vram-type'],
 [28,32,'image-surface','Persistent rows lift from an array into an iridescent image surface.','gpu-surface'],
 [32,34,'image-raster','The same surface is seen through its regular raster samples.','gpu-raster'],
 [34,36,'image-macro','The page becomes a close reflective surface with an RGB edge.','gpu-macro'],
 [36,40,'parallel-fold','Parallel rows develop a complete continuous image.','gpu-fold'],
 [40,41,'scan-color','A tightly framed color raster carries the previous contour.','gpu-color'],
 [41,42,'scan-line','A wire representation retains the same image topology.','gpu-wire'],
 [42,44,'scan-partition','Two render representations share one image and one time.','gpu-partition'],
 [44,48,'image-return','Raster samples resolve into one complete page again.','gpu-return'],
 [48,52,'swap-type','Delayed bands of swap catch up into an undistorted word.','swap-type'],
 [52,56,'backing-pages','The page moves into a deep layered archive.','swap-stack'],
 [56,60,'page-retrieval','A single selected page separates from the stored layers.','swap-retrieve'],
 [60,64,'latency','A visible delayed page catches its current target at a decisive instant.','swap-delay'],
 [64,68,'archive-fold','Stored pages fan together and return one ready page.','swap-fan'],
 [68,72,'pressure','Working pages reflow rapidly around a growing occupied region.','pressure'],
 [72,76,'three-spaces','Three distinct spaces remain independently active in an editorial triptych.','triptych'],
 [76,77,'ram-reprise','A familiar RAM exchange returns at close scale.','ram-detail'],
 [77,78,'vram-reprise','The raster image returns at close scale.','gpu-raster'],
 [78,79,'swap-reprise','The selected archive page returns at close scale.','swap-retrieve'],
 [79,80,'metal-reprise','The shared page silhouette punctuates the three spaces.','metal'],
 [80,84,'shared-page','Three broad material bands converge into the one cut-corner contour.','interleave'],
 [84,88,'accelerando','Short material discoveries preserve the focal silhouette.','accelerando'],
 [88,92,'resolution','Three material regions settle together as one complete page.','resolution'],
 [92,96,'names','The resolved page holds, with the three names in one quiet line below it.','final']
];
const events=[['origin',0],['ram',8],['working-set',12],['vram',24],['image-surface',28],['swap',48],['retrieval',56],['catchup',63],['pressure',68],['triptych',72],['accelerando',84],['resolution',88],['last-chord',92]].map(([id,b])=>({id,at:b*beat,kind:'semantic-action'}));
const plan={
 schema_version:1,
 title:'MEMORY / IN MOTION',
 brief:'用 motion skills 做一个炫技短视频，主题是内存、显存和 swap。',
 evidence:'Illustrative graphic film; page motion and scale are artistic metaphors, with no measured hardware claims. The GPU is depicted as a discrete-memory system. Swap is modeled as disk-backed paging for this passage; zram is a separate in-memory implementation.',
 video:{width:1920,height:1080,fps:60,duration:40,audio:'required',codec:'h264',pixel_format:'yuv420p'},
 music:{bpm:144,beats_per_bar:4,bars:24},
 shots:definitions.map(([a,b,id,purpose,scene])=>({id,start:a*beat,end:b*beat,purpose,scene,focal_subject:'A data page with a clipped upper-right corner',camera_reason:scene.includes('detail')||scene.includes('macro')?'Reveal the local action at a larger scale':'Retain the page focal region while material and space change',primary_skill:scene.startsWith('gpu')||scene.startsWith('ram')?'representation-flow':'fable-promo',evidence:'Illustrative; not a benchmark or literal bus/data-flow diagram'})),
 events,
 sound_cues:events.map(e=>({id:'cue-'+e.id,event:e.id,duration:0})),
 text:[
  {id:'ram',text:'RAM',enter:8*beat,readable_from:8*beat+0.4,readable_until:12*beat-0.12,exit:12*beat,min_hold:1,bounds:{x:300,y:260,width:1320,height:560}},
  {id:'vram',text:'VRAM',enter:24*beat,readable_from:24*beat+0.35,readable_until:28*beat-0.1,exit:28*beat,min_hold:1,bounds:{x:230,y:295,width:1460,height:500}},
  {id:'swap',text:'swap',enter:48*beat,readable_from:48*beat+0.4,readable_until:52*beat-0.12,exit:52*beat,min_hold:1,bounds:{x:250,y:310,width:1420,height:500}},
  {id:'final',text:'RAM / VRAM / swap',enter:92*beat,readable_from:92*beat+0.25,readable_until:40,exit:40,min_hold:1.2,bounds:{x:350,y:890,width:1220,height:110}}
 ],
 selected_skills:['motion-skills','fable-promo','representation-flow','palette-led-montage','soft-type-reveals','motion-sound-design','motion-soundtrack'],
 sources:[
  {title:'Linux kernel: Swap Management',url:'https://www.kernel.org/doc/gorman/html/understand/understand014.html'},
  {title:'NVIDIA CUDA programming model: host and device memory',url:'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html'},
  {title:'Linux kernel: zram',url:'https://www.kernel.org/doc/html/latest/admin-guide/blockdev/zram.html'}
 ]
};
writeFileSync(new URL('./plan.json',import.meta.url),JSON.stringify(plan,null,2)+'\n');
console.log(`${plan.shots.length} original shots, ${plan.video.duration}s, ${plan.video.fps}fps`);
