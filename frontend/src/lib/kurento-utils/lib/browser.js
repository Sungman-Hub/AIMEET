/*
 * (C) Copyright 2015 Kurento (http://kurento.org/)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// Don't run on Internet Explorer 8, so exit inmediatly
if (typeof window !== 'undefined' && window.addEventListener) {
  // 동적 import – index.js 는 이미 ESM
  import('./index.js').then(mod => {
    Object.assign(exported, mod.default || mod);
  });
}

const exported = {};
export default exported;
