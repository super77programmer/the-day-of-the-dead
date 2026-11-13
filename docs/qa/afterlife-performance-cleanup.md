# Afterlife performance and hotspot follow-up

Baseline: published source commit `d4c7a9e7c41a9352a6a5689fece0a58f211f9fbb` (Site version 33).

The 44 Afterlife plaza canopy flags now use four instanced meshes, one per existing material. Their original positions, colors, independent sway phases, and reduced-motion freeze are retained. This reduces the maximum canopy mesh submissions from 44 to four when all are visible; this is a structural count, not a measured frame-rate improvement. Instancing may also change frustum culling granularity. The existing performance test now samples the actual concert viewpoint.

Projected interactive hotspot buttons are filtered when their estimated rectangles overlap. A focused button has priority, followed by nearer buttons. This addresses HTML hotspot overlap; it does not establish that all labels in the 3D scene are legible.

A CPU-only geometry investigation sampled 180 parade phases. Although the existing concert position has about 2.81 m of clearance from actor bounding boxes, conservative actor bounding boxes intersected a ray from the camera to stage center in 52 samples. This is not a rendered visibility measurement, but it means a clear stage view throughout the parade remains unverified. Alternate positions require visual review before adoption; no speculative camera change was made.

The previously reported expert patch and screenshots were not available in this workspace, so this is an independent implementation and does not reproduce that patch's performance measurements. The managed preview relay/browser was unavailable during the preceding review. Rendered desktop/mobile acceptance, actual stage visibility, audio synchronization, and performance on hardware GPUs and physical phones remain outstanding. Software-rendered performance was previously very poor; no speedup is asserted here without a new measurement.
