<?php

namespace App\Controllers;

class Home extends BaseController
{
    public function index(): string
    {
        $session = session();
        $login = $session->has('role');
        $config = ['batas' => 1.2, 'gelap' => false];
        $data = [];

        if ($login) {
            $db = db_connect();
            $settings = $db->table('tb_pengaturan')->get()->getResultArray();
            foreach ($settings as $setting) {
                if ($setting['kunci'] === 'batas') {
                    $config['batas'] = (float) $setting['nilai'];
                } elseif ($setting['kunci'] === 'gelap') {
                    $config['gelap'] = $setting['nilai'] === '1';
                }
            }
            $data = model(\App\Models\StokModel::class)->getAll();
        }

        return view('spbu', [
            'app' => [
                'login' => $login,
                'role'  => $session->get('role'),
                'cfg'   => $config,
                'data'  => $data,
            ],
        ]);
    }
}
