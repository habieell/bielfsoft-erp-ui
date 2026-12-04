import { IUser } from '@/types/employee';
import { Button } from '@/components/ui/button';
import { ArrowRightFromLine } from 'lucide-react';
import Avatar from '@/components/ui/Avatar';

type Props = {
  data: IUser;
  onConfirm: () => void;
};

export function UserPreview({ data, onConfirm }: Props) {
  return (
    <div className="flex flex-col items-center space-y-4 text-center">
      <h2 className="text-lg font-semibold">Selamat datang kembali</h2>

      {/* Avatar */}
      <Avatar
        src={data?.photo_url || '/images/avatar.svg'}
        alt={data?.nickname || 'Avatar'}
        size={128}
        className="transition-transform hover:scale-105"
      />

      {/* Identity */}
      <div className="space-y-1">
        <p className="text-base font-medium">
          {data.first_name} {data.last_name}
        </p>

        <p className="text-muted-foreground text-sm">
          {data?.department?.name} · {data?.position_level?.name}
        </p>
      </div>

      {/* Action */}
      <Button onClick={onConfirm} className="mt-2 w-full gap-2 bg-black">
        Masuk Dashboard
        <ArrowRightFromLine className="h-4 w-4" />
      </Button>
    </div>
  );
}
