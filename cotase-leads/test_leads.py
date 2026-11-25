import unittest,json,tempfile,zipfile
from pathlib import Path
from leads import ROOT,csv_rows,pipeline,valid_cnpj,export,safe_cell,rfb_rows
class Tests(unittest.TestCase):
    def setUp(self):
        self.cfg=json.loads((ROOT/'config.json').read_text())
        self.rows=list(csv_rows(ROOT/'fixtures/demo.csv'))
    def test_demo(self):
        leads,stats=pipeline(self.rows,self.cfg,True)
        self.assertEqual(len(leads),4);self.assertEqual(stats['duplicados'],1)
        self.assertEqual(stats['excluidos'],1);self.assertTrue(all(x['demo'] for x in leads))
    def test_real_rejects_fake_ids(self):
        self.assertEqual(pipeline(self.rows,self.cfg)[0],[])
    def test_cnpj(self):
        self.assertTrue(valid_cnpj('11222333000181'));self.assertFalse(valid_cnpj('11222333000182'))
    def test_suppression(self):
        leads,stats=pipeline(self.rows,self.cfg,True,{'00000000000002'})
        self.assertEqual(len(leads),3);self.assertEqual(stats['suprimidos'],2)
    def test_score(self):
        leads,_=pipeline(self.rows,self.cfg,True)
        self.assertEqual([x['score'] for x in leads],sorted([x['score'] for x in leads],reverse=True))
    def test_inactive(self):
        row=dict(self.rows[0],status='BAIXADA')
        self.assertEqual(pipeline([row],self.cfg,True)[0],[])
    def test_formula(self):
        self.assertEqual(safe_cell('=1+1'),"'=1+1")
    def test_export(self):
        leads,stats=pipeline(self.rows,self.cfg,True)
        leads[0]['nome']='<script>alert(1)</script>'
        with tempfile.TemporaryDirectory() as d:
            export(d,leads,stats,True)
            self.assertIn('&lt;script&gt;',Path(d,'report.html').read_text())
            self.assertTrue(Path(d,'leads.csv').exists())
    def test_zip(self):
        with tempfile.TemporaryDirectory() as d:
            m=Path(d,'Municipios.zip');e=Path(d,'Estabelecimentos.zip')
            with zipfile.ZipFile(m,'w') as z:z.writestr('MUNICCSV','1234;IBIUNA\n')
            row=['']*30
            for k,v in {0:'11222333',1:'0001',2:'81',4:'Empresa teste',5:'02',11:'0121101',19:'SP',20:'1234'}.items():row[k]=v
            with zipfile.ZipFile(e,'w') as z:z.writestr('ESTAB',';'.join(row)+'\n')
            leads,_=pipeline(rfb_rows([e],m,'SP',{'ibiuna'}),self.cfg)
            self.assertEqual(len(leads),1);self.assertEqual(leads[0]['municipio'],'Ibiúna')
if __name__=='__main__':unittest.main()
