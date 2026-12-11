<?php

namespace App\Controllers;

use App\Libraries\StokDemoData;
use App\Models\StokModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class Api extends BaseController
{
    public function index(): ResponseInterface
    {
        $input = $this->request->getJSON(true);
        $input = is_array($input) ? $input : [];
        $action = (string) $this->request->getGet('aksi');
        $session = session();
        $db = db_connect();
        $stok = model(StokModel::class);

        try {
            if ($action === 'login') {
                $role = (string) ($input['role'] ?? '');
                $user = $db->table('tb_user')
                    ->select('password_hash')
                    ->where('username', (string) ($input['username'] ?? ''))
                    ->where('role', $role)
                    ->get()
                    ->getRowArray();

                if ($user && password_verify((string) ($input['password'] ?? ''), $user['password_hash'])) {
                    $session->regenerate(true);
                    $session->set('role', $role);

                    return $this->respond(['ok' => true]);
                }

                return $this->respond(['error' => 'Username atau password salah.'], 401);
            }

            $role = $session->get('role');
            if (!$role) {
                return $this->respond(['error' => 'Silakan login dulu.'], 401);
            }

            $adminActions = ['hapus', 'import', 'restore', 'reset', 'hapusSemua', 'batas', 'pw'];
            if (in_array($action, $adminActions, true) && $role !== 'admin') {
                return $this->respond(['error' => 'Aksi ini hanya tersedia untuk admin.'], 403);
            }

            switch ($action) {
                case 'data':
                    return $this->respond([
                        'data' => $stok->getAll(),
                        'cfg'  => $this->getSettings(),
                    ]);

                case 'simpan':
                    $row = $stok->clean($input);
                    if ($row === []) {
                        return $this->respond(['error' => 'Tidak ada data yang dapat disimpan.'], 422);
                    }
                    if (!empty($input['kode_bbm'])) {
                        $stok->updateById((int) $input['kode_bbm'], $row);
                    } else {
                        $stok->insertRow($row);
                    }

                    return $this->respond(['ok' => true]);

                case 'hapus':
                    $db->table('tb_stok')->where('kode_bbm', (int) ($input['id'] ?? 0))->delete();

                    return $this->respond(['ok' => true]);

                case 'import':
                    $stok->insertRows($this->getRows($input));

                    return $this->respond(['ok' => true]);

                case 'restore':
                    $stok->replaceAll($this->getRows($input));

                    return $this->respond(['ok' => true]);

                case 'reset':
                    $stok->replaceAll(StokDemoData::rows());

                    return $this->respond(['ok' => true]);

                case 'hapusSemua':
                    $db->table('tb_stok')->emptyTable();

                    return $this->respond(['ok' => true]);

                case 'batas':
                    $this->setSetting('batas', (string) max(1, (float) ($input['batas'] ?? 1.2)));

                    return $this->respond(['ok' => true]);

                case 'pw':
                    $targetRole = ($input['role'] ?? '') === 'karyawan' ? 'karyawan' : 'admin';
                    $password = (string) ($input['password'] ?? '');
                    if (mb_strlen($password) < 6) {
                        return $this->respond(['error' => 'Password minimal 6 karakter.'], 422);
                    }
                    $db->table('tb_user')
                        ->where('role', $targetRole)
                        ->update(['password_hash' => password_hash($password, PASSWORD_DEFAULT)]);

                    return $this->respond(['ok' => true]);

                case 'tema':
                    $this->setSetting('gelap', !empty($input['gelap']) ? '1' : '0');

                    return $this->respond(['ok' => true]);

                case 'logout':
                    $session->destroy();

                    return $this->respond(['ok' => true]);

                default:
                    return $this->respond(['error' => 'Aksi tidak dikenal.'], 404);
            }
        } catch (Throwable $exception) {
            log_message('error', 'SPBU API error ({action}): {message}', [
                'action'  => $action,
                'message' => $exception->getMessage(),
            ]);

            return $this->respond(['error' => 'Terjadi kesalahan server.'], 500);
        }
    }

    /**
     * @param array<string, mixed> $input
     * @return list<array<string, mixed>>
     */
    private function getRows(array $input): array
    {
        $rows = $input['rows'] ?? null;
        if (!is_array($rows) || !array_is_list($rows)) {
            throw new \InvalidArgumentException('Daftar baris tidak valid.');
        }

        return array_map(static function ($row): array {
            if (!is_array($row)) {
                throw new \InvalidArgumentException('Format baris tidak valid.');
            }

            return $row;
        }, $rows);
    }

    /**
     * @return array{batas: float, gelap: bool}
     */
    private function getSettings(): array
    {
        $rows = db_connect()->table('tb_pengaturan')->get()->getResultArray();
        $settings = array_column($rows, 'nilai', 'kunci');

        return [
            'batas' => (float) ($settings['batas'] ?? 1.2),
            'gelap' => ($settings['gelap'] ?? '0') === '1',
        ];
    }

    private function setSetting(string $key, string $value): void
    {
        $db = db_connect();
        $exists = $db->table('tb_pengaturan')->where('kunci', $key)->countAllResults() > 0;
        $builder = $db->table('tb_pengaturan');
        $record = ['kunci' => $key, 'nilai' => $value];

        if ($exists) {
            $builder->where('kunci', $key)->update(['nilai' => $value]);
        } else {
            $builder->insert($record);
        }
    }

    private function respond(array $body, int $status = 200): ResponseInterface
    {
        return $this->response->setStatusCode($status)->setJSON($body);
    }
}
