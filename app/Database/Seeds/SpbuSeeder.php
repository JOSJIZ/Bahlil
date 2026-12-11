<?php

namespace App\Database\Seeds;

use App\Libraries\StokDemoData;
use CodeIgniter\Database\Seeder;

class SpbuSeeder extends Seeder
{
    public function run()
    {
        $users = $this->db->table('tb_user');
        if ($users->countAllResults() === 0) {
            $users->insertBatch([
                [
                    'username'      => 'admin',
                    'password_hash' => password_hash('admin123', PASSWORD_DEFAULT),
                    'role'          => 'admin',
                ],
                [
                    'username'      => 'karyawan',
                    'password_hash' => password_hash('karyawan123', PASSWORD_DEFAULT),
                    'role'          => 'karyawan',
                ],
            ]);
        }

        $settings = $this->db->table('tb_pengaturan');
        foreach (['batas' => '1.2', 'gelap' => '0', 'seeded' => '1'] as $key => $value) {
            if ($settings->where('kunci', $key)->countAllResults() === 0) {
                $settings->insert(['kunci' => $key, 'nilai' => $value]);
            }
        }

        $stock = $this->db->table('tb_stok');
        if ($stock->countAllResults() === 0) {
            $stock->insertBatch(StokDemoData::rows());
        }
    }
}
