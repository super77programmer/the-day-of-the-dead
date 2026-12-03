import * as T from 'three';
import type {TaxiCity} from './city';

/**
 * Numeric measurement of the tx2 city scene graph. The lane report (REPORT.md)
 * quotes these figures and the lane test re-measures the city and asserts the
 * report has not drifted from the build.
 */

export type CityMetrics = {
  /** Every Mesh and InstancedMesh under the city root. */
  meshes: number;
  instancedMeshes: number;
  /** Meshes that draw more than once from one geometry (InstancedMesh). */
  drawCalls: number;
  /** Total triangles rendered across all instances (scene graph estimate). */
  triangles: number;
  /** Triangles contributed by instanced content. */
  instancedTriangles: number;
  /** Total instance count across all InstancedMeshes. */
  instances: number;
  materials: number;
  geometries: number;
};

function trianglesOf(geometry: T.BufferGeometry): number {
  const index = geometry.getIndex();
  const position = geometry.getAttribute('position');
  if (!position) return 0;
  return Math.floor((index ? index.count : position.count) / 3);
}

export function measureCity(root: T.Object3D): CityMetrics {
  let meshes = 0, instancedMeshes = 0, triangles = 0, instancedTriangles = 0, instances = 0, drawCalls = 0;
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const mesh = object as T.Mesh;
    meshes++;
    drawCalls += Array.isArray(mesh.material) ? mesh.material.length : 1;
    const geometry = mesh.geometry as T.BufferGeometry;
    geometries.add(geometry);
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) materials.add(material);
    const tris = trianglesOf(geometry);
    if (mesh instanceof T.InstancedMesh) {
      instancedMeshes++;
      instances += mesh.count;
      instancedTriangles += tris * mesh.count;
      triangles += tris * mesh.count;
    } else {
      triangles += tris;
    }
  });
  return {meshes, instancedMeshes, drawCalls, triangles, instancedTriangles, instances, materials: materials.size, geometries: geometries.size};
}

/**
 * Flat numeric report for the city: build counts from the builder plus scene
 * graph measurements. REPORT.md embeds exactly this object as JSON; the lane
 * test asserts the two agree.
 */
export function cityNumbers(city: TaxiCity, metrics: CityMetrics): Record<string, number> {
  return {
    fareStops: city.counts.fareStops,
    buildings: city.counts.buildings,
    streetlights: city.counts.streetlights,
    papelFlags: city.counts.papelFlags,
    petals: city.counts.petals,
    ofrendas: city.counts.ofrendas,
    alebrijes: city.counts.alebrijes,
    trafficCars: city.counts.trafficCars,
    meshes: metrics.meshes,
    instancedMeshes: metrics.instancedMeshes,
    drawCalls: metrics.drawCalls,
    triangles: metrics.triangles,
    instancedTriangles: metrics.instancedTriangles,
    instances: metrics.instances,
    materials: metrics.materials,
  };
}
