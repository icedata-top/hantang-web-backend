import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input, Popover, Tooltip } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import './ListSearchButton.css';

const { Search } = Input;

export default function ListSearchButton() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSearch = (rawValue) => {
    const keyword = (rawValue ?? '').trim();
    if (!keyword) return;
    setOpen(false);
    navigate(`/uniseek?keyword=${encodeURIComponent(keyword)}`);
  };

  return (
    <Popover
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      destroyOnHidden
      classNames={{ root: 'list-search-popover' }}
      content={(
        <Search
          autoFocus
          allowClear
          placeholder={t('搜索一首歌，一位虚拟歌手，或一位创作者')}
          enterButton={t('搜索')}
          className="list-search-input"
          onSearch={handleSearch}
        />
      )}
    >
      <span className="list-search-trigger-wrap">
        <Tooltip title={t('搜索')} trigger={open ? [] : ['hover', 'focus']}>
          <Button
            className="ds-button list-search-trigger"
            data-variant="normal"
            icon={<SearchOutlined aria-hidden="true" />}
            aria-label={t('搜索')}
            aria-expanded={open}
            aria-haspopup="dialog"
          />
        </Tooltip>
      </span>
    </Popover>
  );
}
