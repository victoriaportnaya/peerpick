"""Run from repo root with a directory containing the pinned tokenizer and model.
All inputs are public labels in this repository. There are no user prompts or course files.
"""
import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

# Xenova/paraphrase-multilingual-MiniLM-L12-v2, revision 2c4055b12046f11709e9df2c122e59ffbdc2f900
model = Path(sys.argv[1])
for name, digest in [
    ("tokenizer.json", "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441"),
    ("model_quantized.onnx", "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc"),
]:
    if hashlib.sha256((model/name).read_bytes()).hexdigest() != digest:
        raise ValueError("Unexpected model file " + name)
script = """
const fs=require('node:fs'),vm=require('node:vm');
const code=['subjects.js','goal-paths.js'].map(f=>fs.readFileSync(f,'utf8')).join('\\n');
const {areas,goalPaths,goalAreasUK}=vm.runInNewContext(code+'\\n;({areas,goalPaths,goalAreasUK})');
const labels = Object.entries(areas).map(([id,[name]])=>[id,name,goalAreasUK[id]]);
for(const path of goalPaths){
 const skills=path.skills.slice(0,6);
 labels.push(['@'+path.id,[path.en,path.reasonEN,...skills.map(k=>areas[k][0])].join('. '),
                          [path.uk,path.reasonUK,...skills.map(k=>goalAreasUK[k])].join('. ')]);
}
console.log(JSON.stringify(labels));
"""
rows = json.loads(subprocess.check_output(["node","-e",script]))
tokenizer = Tokenizer.from_file(str(model/"tokenizer.json"))
tokenizer.enable_truncation(max_length=128)
tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
ort.disable_telemetry_events()
opts = ort.SessionOptions()
opts.intra_op_num_threads = 3
session = ort.InferenceSession(str(model/"model_quantized.onnx"),opts,providers=["CPUExecutionProvider"])

def unit(x):
    return x/np.linalg.norm(x,axis=-1,keepdims=True)

def encode(strings):
    items = tokenizer.encode_batch(strings)
    ids = np.array([x.ids for x in items],dtype=np.int64)
    mask = np.array([x.attention_mask for x in items],dtype=np.int64)
    states = session.run(None,dict(input_ids=ids,attention_mask=mask,token_type_ids=np.zeros_like(ids)))[0]
    return unit((states*mask[:,:,None]).sum(axis=1))

embeddings = []
for i in range(0,len(rows),8):
    batch=rows[i:i+8]
    em=encode([s for _,en,uk in batch for s in [en,uk]])
    embeddings.extend(unit(.6*em[0::2]+.4*em[1::2]))
vectors = np.stack(embeddings)
for group in (True,False):
    indices = [i for i,row in enumerate(rows) if row[0].startswith('@')==group]
    vectors[indices]=unit(vectors[indices]-vectors[indices].mean(axis=0))
out={}
for (key,_,_),v in zip(rows,vectors):
    q=np.rint(127*v/np.abs(v).max()).astype(np.int8)
    assert q.shape==(384,) and key not in out
    out[key]=base64.b64encode(q.tobytes()).decode("ascii")
Path('goal-vectors.js').write_text("// Public goal and subject labels only. See tools/build-goals.py\nconst goalVectors="+json.dumps(out,indent=1)+";\n")
print("Embedded",len(rows),"bilingual labels")
