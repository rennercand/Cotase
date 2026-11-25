import unittest,tempfile,json
from pathlib import Path
from coletor import parse, discover, write_snapshot, FIXTURE, INDEX

class Tests(unittest.TestCase):
 def test_fixture(self):
  rows=parse(FIXTURE.read_bytes(),'',True); self.assertEqual(len(rows),7); self.assertTrue(all(x['demo'] for x in rows)); self.assertEqual(rows[0]['price'],12.5)
 def test_invalid(self):
  with self.assertRaises(ValueError): parse(b'produto;preco\na;2',INDEX)
 def test_discover(self):
  html='<a href="precos_diarios_20261124.csv">CSV</a><a href="precos_diarios_20261123.csv">CSV</a><a href="https://evil.com/precos_diarios_99999999.csv">CSV</a>'
  self.assertTrue(discover(html).endswith('20261124.csv'))
 def test_history(self):
  rows=parse(FIXTURE.read_bytes(),'',True)
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'quotes.json'; self.assertEqual(write_snapshot(p,rows,True),7); self.assertEqual(write_snapshot(p,rows,True),7); self.assertTrue(json.loads(p.read_text())['demo'])
 def test_conflicting_row(self):
  raw=b'produto;ceasa;data;preco;unidade\nA;B;2026-01-01;2;kg\nA;B;2026-01-01;3;kg\n'
  with self.assertRaises(ValueError): parse(raw,INDEX)
if __name__=='__main__': unittest.main()
