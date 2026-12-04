import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** Compile each fixture's dependency graph once and keep the test's Three identity. */
export async function bundleWorldFixture(contents) {
  const {outputFiles} = await build({
    stdin: {contents, resolveDir: root, sourcefile: 'world-test-fixture.mjs'},
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    plugins: [{
      name: 'shared-three-instance',
      setup(builder) {
        builder.onResolve({filter: /^three(?:\/|$)/}, ({path}) => ({
          path: import.meta.resolve(path),
          external: true,
        }));
      },
    }],
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
}
